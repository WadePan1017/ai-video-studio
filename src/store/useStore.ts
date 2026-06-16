import { create } from 'zustand'
import { nanoid } from 'nanoid'
import type { AppNode, AppEdge, Character, Scene, Project, Platform, VideoProvider } from '../types'
import { generateStoryboard } from '../services/aiProviders'
import { generateShotVideo as generateVideo } from '../services/videoProviders'

// Debounce utility for auto-save
function createDebounce<T extends (...args: unknown[]) => void>(fn: T, delay: number): T & { cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null
  const debounced = ((...args: unknown[]) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      fn(...args)
      timer = null
    }, delay)
  }) as T & { cancel: () => void }
  debounced.cancel = () => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }
  return debounced
}

export type AIProvider = 'deepseek' | 'mimo'

interface AppState {
  projects: Project[]
  currentProjectId: string | null
  nodes: AppNode[]
  edges: AppEdge[]
  characters: Character[]
  scenes: Scene[]
  selectedNodeId: string | null
  selectedPlatform: Platform
  selectedModel: AIProvider
  mimoApiKey: string
  deepSeekApiKey: string
  isGenerating: boolean
  selectedVideoProvider: VideoProvider
  saveStatus: 'idle' | 'saving' | 'saved'
  bottomPanelTab: 'ai' | 'script' | 'table' | 'prompts' | 'export'
  leftSidebarTab: 'projects' | 'characters' | 'scenes' | 'templates'
  aiOutput: string
  generationSource: 'deepseek' | 'mimo' | 'mock' | null
  isBatchGeneratingVideo: boolean
  batchVideoProgress: { total: number; completed: number; failed: number; generating: number }

  // Project actions
  createProject: (name: string) => string
  setCurrentProject: (id: string) => void
  deleteProject: (id: string) => void
  saveCurrentProject: () => void
  loadProjects: () => void

  // Node actions
  setNodes: (nodes: AppNode[] | ((prev: AppNode[]) => AppNode[])) => void
  setEdges: (edges: AppEdge[] | ((prev: AppEdge[]) => AppEdge[])) => void
  addNode: (node: AppNode) => void
  updateNodeData: (nodeId: string, data: Record<string, unknown>) => void
  deleteNode: (nodeId: string) => void
  setSelectedNode: (id: string | null) => void

  // Character actions
  addCharacter: (char: Omit<Character, 'id'>) => void
  updateCharacter: (id: string, data: Partial<Character>) => void
  deleteCharacter: (id: string) => void

  // Scene actions
  addScene: (scene: Omit<Scene, 'id'>) => void
  updateScene: (id: string, data: Partial<Scene>) => void
  deleteScene: (id: string) => void

  // UI actions
  setSaveStatus: (status: AppState['saveStatus']) => void
  setSelectedPlatform: (platform: Platform) => void
  setSelectedModel: (model: AIProvider) => void
  setMimoApiKey: (key: string) => void
  setDeepSeekApiKey: (key: string) => void
  setIsGenerating: (val: boolean) => void
  setBottomPanelTab: (tab: AppState['bottomPanelTab']) => void
  setLeftSidebarTab: (tab: AppState['leftSidebarTab']) => void
  setAiOutput: (output: string) => void

  // Generation actions
  generateStory: (idea: string) => void
  generateShotVideo: (shotId: string) => void
  generateAllShotVideos: () => void
  retryFailedShotVideos: () => void
  setSelectedVideoProvider: (provider: VideoProvider) => void
}

const STORAGE_KEY = 'ai-video-studio-projects'

let debouncedSave: ReturnType<typeof createDebounce> | null = null

function loadFromStorage(): Project[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY)
    return data ? JSON.parse(data) : []
  } catch {
    return []
  }
}

function saveToStorage(projects: Project[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects))
}

export const useStore = create<AppState>((set, get) => {
  // Initialize debounced save
  if (!debouncedSave) {
    debouncedSave = createDebounce(() => {
      get().saveCurrentProject()
    }, 800)
  }

  return {
  projects: loadFromStorage(),
  currentProjectId: null,
  nodes: [],
  edges: [],
  characters: [],
  scenes: [],
  selectedNodeId: null,
  selectedPlatform: '即梦',
  selectedModel: 'deepseek',
  mimoApiKey: localStorage.getItem('mimo-api-key') || '',
  deepSeekApiKey: localStorage.getItem('deepseek-api-key') || '',
  isGenerating: false,
  selectedVideoProvider: 'runway',
  saveStatus: 'idle',
  bottomPanelTab: 'ai',
  leftSidebarTab: 'projects',
  aiOutput: '',
  generationSource: null,
  isBatchGeneratingVideo: false,
  batchVideoProgress: { total: 0, completed: 0, failed: 0, generating: 0 },

  createProject: (name: string) => {
    const id = nanoid()
    const project: Project = {
      id,
      name,
      description: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      nodes: [],
      edges: [],
      characters: [],
      scenes: [],
    }
    const projects = [...get().projects, project]
    saveToStorage(projects)
    set({
      projects,
      currentProjectId: id,
      nodes: [],
      edges: [],
      characters: [],
      scenes: [],
    })
    return id
  },

  setCurrentProject: (id: string) => {
    const project = get().projects.find(p => p.id === id)
    if (project) {
      set({
        currentProjectId: id,
        nodes: project.nodes,
        edges: project.edges,
        characters: project.characters,
        scenes: project.scenes,
        selectedNodeId: null,
      })
    }
  },

  deleteProject: (id: string) => {
    const projects = get().projects.filter(p => p.id !== id)
    saveToStorage(projects)
    if (get().currentProjectId === id) {
      set({
        projects,
        currentProjectId: null,
        nodes: [],
        edges: [],
        characters: [],
        scenes: [],
      })
    } else {
      set({ projects })
    }
  },

  saveCurrentProject: () => {
    const { currentProjectId, nodes, edges, characters, scenes, projects } = get()
    if (!currentProjectId) return
    set({ saveStatus: 'saving' })
    const updated = projects.map(p =>
      p.id === currentProjectId
        ? { ...p, nodes, edges, characters, scenes, updatedAt: new Date().toISOString() }
        : p
    )
    saveToStorage(updated)
    set({ projects: updated, saveStatus: 'saved' })
    setTimeout(() => set({ saveStatus: 'idle' }), 2000)
  },

  loadProjects: () => {
    set({ projects: loadFromStorage() })
  },

  setNodes: (nodesOrFn) => {
    if (typeof nodesOrFn === 'function') {
      set({ nodes: nodesOrFn(get().nodes) })
    } else {
      set({ nodes: nodesOrFn })
    }
  },

  setEdges: (edgesOrFn) => {
    if (typeof edgesOrFn === 'function') {
      set({ edges: edgesOrFn(get().edges) })
    } else {
      set({ edges: edgesOrFn })
    }
  },

  addNode: (node: AppNode) => {
    set({ nodes: [...get().nodes, node] })
  },

  updateNodeData: (nodeId: string, data: Record<string, unknown>) => {
    set({
      nodes: get().nodes.map(n =>
        n.id === nodeId ? { ...n, data: { ...n.data, ...data } } : n
      ),
    })
    // Auto-save after node data change
    debouncedSave?.()
  },

  deleteNode: (nodeId: string) => {
    set({
      nodes: get().nodes.filter(n => n.id !== nodeId),
      edges: get().edges.filter(e => e.source !== nodeId && e.target !== nodeId),
      selectedNodeId: get().selectedNodeId === nodeId ? null : get().selectedNodeId,
    })
  },

  setSelectedNode: (id) => set({ selectedNodeId: id }),

  addCharacter: (char) => {
    const id = nanoid()
    set({ characters: [...get().characters, { ...char, id }] })
  },

  updateCharacter: (id, data) => {
    set({
      characters: get().characters.map(c =>
        c.id === id ? { ...c, ...data } : c
      ),
    })
  },

  deleteCharacter: (id) => {
    set({ characters: get().characters.filter(c => c.id !== id) })
  },

  addScene: (scene) => {
    const id = nanoid()
    set({ scenes: [...get().scenes, { ...scene, id }] })
  },

  updateScene: (id, data) => {
    set({
      scenes: get().scenes.map(s =>
        s.id === id ? { ...s, ...data } : s
      ),
    })
  },

  deleteScene: (id) => {
    set({ scenes: get().scenes.filter(s => s.id !== id) })
  },

  setSaveStatus: (status) => set({ saveStatus: status }),
  setSelectedPlatform: (platform) => set({ selectedPlatform: platform }),
  setSelectedModel: (model) => set({ selectedModel: model }),
  setMimoApiKey: (key) => {
    localStorage.setItem('mimo-api-key', key)
    set({ mimoApiKey: key })
  },
  setDeepSeekApiKey: (key) => {
    localStorage.setItem('deepseek-api-key', key)
    set({ deepSeekApiKey: key })
  },
  setIsGenerating: (val) => set({ isGenerating: val }),
  setSelectedVideoProvider: (provider) => set({ selectedVideoProvider: provider }),
  setBottomPanelTab: (tab) => set({ bottomPanelTab: tab }),
  setLeftSidebarTab: (tab) => set({ leftSidebarTab: tab }),
  setAiOutput: (output) => set({ aiOutput: output }),

  generateShotVideo: async (shotId: string) => {
    const { selectedVideoProvider, updateNodeData, nodes } = get()
    const shotNode = nodes.find(n => n.id === shotId)
    if (!shotNode || shotNode.type !== 'shot') return

    const d = shotNode.data as Record<string, string>
    updateNodeData(shotId, { videoStatus: 'generating', videoError: '' })

    try {
      const result = await generateVideo({
        shotId,
        prompt: d.videoPrompt || d.description || '',
        provider: selectedVideoProvider,
      })

      updateNodeData(shotId, {
        videoStatus: result.status,
        videoUrl: result.videoUrl || '',
        videoProvider: result.provider,
        videoTaskId: result.taskId,
        videoError: '',
      })
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err)
      updateNodeData(shotId, { videoStatus: 'failed', videoError: errorMsg })
    }

    debouncedSave?.()
  },

  generateAllShotVideos: async () => {
    const { nodes, isBatchGeneratingVideo, selectedVideoProvider } = get()
    if (isBatchGeneratingVideo) return

    // Block batch generation for real API (fal) to prevent accidental API spend
    if (selectedVideoProvider === 'fal') {
      alert('真实批量生成会消耗额度，当前版本请先单镜头生成。')
      return
    }

    const shotNodes = nodes.filter(n => n.type === 'shot')
    const toGenerate = shotNodes.filter(n => {
      const d = n.data as Record<string, string>
      return d.videoStatus !== 'completed'
    })

    if (toGenerate.length === 0) return

    set({
      isBatchGeneratingVideo: true,
      batchVideoProgress: {
        total: toGenerate.length,
        completed: 0,
        failed: 0,
        generating: toGenerate.length,
      },
    })

    for (const shot of toGenerate) {
      // Check if still batch generating (user might have stopped)
      if (!get().isBatchGeneratingVideo) break

      const d = shot.data as Record<string, string>
      if (d.videoStatus === 'completed') continue

      get().updateNodeData(shot.id, { videoStatus: 'generating' })

      try {
        const result = await generateVideo({
          shotId: shot.id,
          prompt: (shot.data as Record<string, string>).videoPrompt || '',
          provider: get().selectedVideoProvider,
        })

        get().updateNodeData(shot.id, {
          videoStatus: result.status,
          videoUrl: result.videoUrl || '',
          videoProvider: get().selectedVideoProvider,
          videoTaskId: result.taskId,
        })

        const progress = get().batchVideoProgress
        if (result.status === 'completed') {
          set({ batchVideoProgress: { ...progress, completed: progress.completed + 1, generating: progress.generating - 1 } })
        } else {
          set({ batchVideoProgress: { ...progress, failed: progress.failed + 1, generating: progress.generating - 1 } })
        }
      } catch {
        get().updateNodeData(shot.id, { videoStatus: 'failed' })
        const progress = get().batchVideoProgress
        set({ batchVideoProgress: { ...progress, failed: progress.failed + 1, generating: progress.generating - 1 } })
      }
    }

    set({ isBatchGeneratingVideo: false })
    debouncedSave?.()
  },

  retryFailedShotVideos: async () => {
    const { nodes, isBatchGeneratingVideo } = get()
    if (isBatchGeneratingVideo) return

    const shotNodes = nodes.filter(n => n.type === 'shot')
    const toRetry = shotNodes.filter(n => {
      const d = n.data as Record<string, string>
      return d.videoStatus === 'failed'
    })

    if (toRetry.length === 0) return

    set({
      isBatchGeneratingVideo: true,
      batchVideoProgress: {
        total: toRetry.length,
        completed: 0,
        failed: 0,
        generating: toRetry.length,
      },
    })

    for (const shot of toRetry) {
      if (!get().isBatchGeneratingVideo) break

      get().updateNodeData(shot.id, { videoStatus: 'generating' })

      try {
        const result = await generateVideo({
          shotId: shot.id,
          prompt: (shot.data as Record<string, string>).videoPrompt || '',
          provider: get().selectedVideoProvider,
        })

        get().updateNodeData(shot.id, {
          videoStatus: result.status,
          videoUrl: result.videoUrl || '',
          videoProvider: get().selectedVideoProvider,
          videoTaskId: result.taskId,
        })

        const progress = get().batchVideoProgress
        if (result.status === 'completed') {
          set({ batchVideoProgress: { ...progress, completed: progress.completed + 1, generating: progress.generating - 1 } })
        } else {
          set({ batchVideoProgress: { ...progress, failed: progress.failed + 1, generating: progress.generating - 1 } })
        }
      } catch {
        get().updateNodeData(shot.id, { videoStatus: 'failed' })
        const progress = get().batchVideoProgress
        set({ batchVideoProgress: { ...progress, failed: progress.failed + 1, generating: progress.generating - 1 } })
      }
    }

    set({ isBatchGeneratingVideo: false })
    debouncedSave?.()
  },

  generateStory: async (idea: string) => {
    const { selectedModel, selectedPlatform, mimoApiKey, deepSeekApiKey, currentProjectId, setAiOutput, setNodes, setEdges, setIsGenerating, createProject, setCurrentProject } = get()
    const modelName = selectedModel === 'deepseek' ? 'DeepSeek' : 'MiMo'
    setIsGenerating(true)
    setAiOutput(`正在使用 ${modelName} 生成分镜...\n`)

    // Auto-create project if none exists
    if (!currentProjectId) {
      const projectName = idea.length > 12 ? idea.slice(0, 12) : idea
      const newId = createProject(projectName || '新故事')
      setCurrentProject(newId)
    }

    try {
      const result = await generateStoryboard({
        provider: selectedModel,
        idea,
        platform: selectedPlatform,
        shotCount: 10,
        apiKey: mimoApiKey,
        deepSeekApiKey,
        onChunk: (text) => setAiOutput(text),
      })

      // Build nodes from result
      const storyNodeId = nanoid()
      const charNodeIds = result.characters.map(() => nanoid())
      const sceneNodeIds = result.scenes.map(() => nanoid())
      const shotNodeIds = result.shots.map(() => nanoid())

      const storyNode: AppNode = {
        id: storyNodeId,
        type: 'story',
        position: { x: 400, y: 50 },
        data: {
          label: result.story.title,
          description: result.story.description,
          genre: result.story.genre,
          tone: result.story.tone,
        },
      }

      const charNodes: AppNode[] = result.characters.map((c, i) => ({
        id: charNodeIds[i],
        type: 'character',
        position: { x: 100 + i * 250, y: 300 },
        data: {
          label: c.name,
          age: c.age,
          personality: c.personality,
          appearance: c.appearance,
          clothing: c.clothing,
          speakingStyle: c.speakingStyle,
          referenceImage: '',
          prompt: c.prompt,
        },
      }))

      const sceneNodes: AppNode[] = result.scenes.map((s, i) => ({
        id: sceneNodeIds[i],
        type: 'scene',
        position: { x: 700 + i * 250, y: 300 },
        data: {
          label: s.name,
          location: s.location,
          timeOfDay: s.timeOfDay,
          weather: s.weather,
          mood: s.mood,
          description: s.description,
          imagePrompt: s.imagePrompt,
          videoPrompt: s.videoPrompt,
        },
      }))

      const shotNodes: AppNode[] = result.shots.map((s, i) => ({
        id: shotNodeIds[i],
        type: 'shot',
        position: { x: 100 + (i % 5) * 220, y: 550 + Math.floor(i / 5) * 250 },
        data: {
          label: s.label,
          shotNumber: s.shotNumber,
          description: s.description,
          dialogue: s.dialogue,
          cameraMovement: s.cameraMovement,
          duration: s.duration,
          characterId: charNodeIds[0] || '',
          sceneId: sceneNodeIds[0] || '',
          imagePrompt: s.imagePrompt,
          videoPrompt: s.videoPrompt,
          videoStatus: 'idle' as const,
        },
      }))

      const newNodes = [storyNode, ...charNodes, ...sceneNodes, ...shotNodes]

      const newEdges: AppEdge[] = [
        ...charNodeIds.map(id => ({
          id: `e-story-${id}`,
          source: storyNodeId,
          target: id,
          animated: true,
        })),
        ...sceneNodeIds.map(id => ({
          id: `e-story-${id}`,
          source: storyNodeId,
          target: id,
          animated: true,
        })),
        ...shotNodeIds.flatMap((shotId) => [
          {
            id: `e-${charNodeIds[0]}-${shotId}`,
            source: charNodeIds[0] || '',
            target: shotId,
          },
        ]),
      ]

      // Build characters and scenes for store
      const newCharacters: Character[] = result.characters.map((c, i) => ({
        id: charNodeIds[i],
        name: c.name,
        age: c.age,
        personality: c.personality,
        appearance: c.appearance,
        clothing: c.clothing,
        speakingStyle: c.speakingStyle,
        referenceImage: '',
        prompt: c.prompt,
      }))

      const newScenes: Scene[] = result.scenes.map((s, i) => ({
        id: sceneNodeIds[i],
        name: s.name,
        location: s.location,
        timeOfDay: s.timeOfDay,
        weather: s.weather,
        mood: s.mood,
        description: s.description,
        imagePrompt: s.imagePrompt,
        videoPrompt: s.videoPrompt,
      }))

      setNodes(newNodes)
      setEdges(newEdges)

      // Determine generation source
      const genSource = result.fallback ? 'mock' : selectedModel
      set({
        characters: newCharacters,
        scenes: newScenes,
        generationSource: genSource,
      })

      // Build output text
      const sourceLabel = genSource === 'deepseek' ? 'DeepSeek 真实生成'
        : genSource === 'mimo' ? 'MiMo 真实生成'
        : '本地 mock 生成'
      const sourceNote = `> **生成来源：** ${sourceLabel}\n`
      const fallbackNote = result.fallback
        ? `> **注意：** 真实接口调用失败，已使用本地模拟数据生成。错误信息：${result.error || '未知错误'}\n\n`
        : ''
      const outputLines = [
        `${sourceNote}${fallbackNote}# 故事大纲\n`,
        `**标题：** ${result.story.title}\n`,
        `**类型：** ${result.story.genre} **基调：** ${result.story.tone}\n`,
        `${result.story.description}\n`,
        `\n## 角色设定\n`,
        ...result.characters.map(c =>
          `### ${c.name}（${c.age}岁）\n- 性格：${c.personality}\n- 外貌：${c.appearance}\n- 服装：${c.clothing}\n- 说话风格：${c.speakingStyle}\n`
        ),
        `\n## 场景设定\n`,
        ...result.scenes.map(s =>
          `### ${s.name}\n${s.description}\n`
        ),
        `\n## 分镜脚本\n`,
        ...result.shots.map(s => {
          let shotText = `### ${s.label}\n- 画面：${s.description}\n- 台词：${s.dialogue || '无'}\n- 运镜：${s.cameraMovement}\n- 时长：${s.duration}\n`
          if (s.imagePrompt) shotText += `- 图片提示词：${s.imagePrompt}\n`
          if (s.videoPrompt) shotText += `- 视频提示词：${s.videoPrompt}\n`
          return shotText
        }),
        `\n---\n*生成完毕，共${result.shots.length}个分镜*`,
      ]

      let outputIndex = 0
      const fullOutput = outputLines.join('')
      const interval = setInterval(() => {
        if (outputIndex < fullOutput.length) {
          outputIndex += 3
          setAiOutput(fullOutput.slice(0, outputIndex))
        } else {
          setAiOutput(fullOutput)
          clearInterval(interval)
          // Auto-save after generation completes
          debouncedSave?.()
        }
      }, 15)
    } catch {
      setAiOutput('生成失败，请重试。')
    } finally {
      setIsGenerating(false)
    }
  },
}
})
