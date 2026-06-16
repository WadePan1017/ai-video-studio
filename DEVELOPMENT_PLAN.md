# AI短视频分镜创作工作台 - 开发规范

> 本文档供 Claude Code 执行，按优先级顺序实施。

---

## 📋 项目信息

- **项目路径**：`E:\claude code1\ai-video-studio\`
- **技术栈**：React 19 + TypeScript + Vite 8 + Tailwind CSS 4 + React Flow + Zustand
- **包管理**：npm

---

## 🔧 第一步：修复已知问题（必须先做）

### 1.1 修复 TopBar.tsx 的 Film 组件冲突

**文件**：`src/components/TopBar.tsx`

**问题**：文件顶部从 lucide-react 导入了 `Film`，但组件内部又定义了本地的 `Film` 组件，导致命名冲突。

**修复方案**：
```tsx
// 删除文件顶部的 Film 导入（第 12 行左右）
// import { ..., Film, ... } from 'lucide-react'
// 改为
import { ChevronLeft, ChevronRight, Download, Film, Play, Save, Settings, Wand2 } from 'lucide-react'

// 然后删除文件内部定义的本地 Film 组件（大约第 39-45 行）
// 也就是删除这段：
// const Film = ({ size, className }: { size?: number; className?: string }) => (
//   <svg width={size || 16} height={size || 16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
//     <rect width="18" height="18" x="3" y="3" rx="2.22" ry="2.22" />
//     <line x1="7" x2="7" y1="2" y2="22" />
//     <line x1="17" x2="17" y1="2" y2="22" />
//     <line x1="2" x2="22" y1="12" y2="12" />
//     <line x1="7" x2="17" y1="2" y2="22" />
//     <line x1="7" x2="17" y1="22" y2="2" />
//   </svg>
// )
```

---

## 🔧 第二步：接入 DeepSeek API（核心功能）

### 2.1 新建 API 服务文件

**新建文件**：`src/services/deepseek.ts`

```typescript
const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions'
const STORAGE_KEY = 'ai-video-studio-api-key'

export function getApiKey(): string {
  return localStorage.getItem(STORAGE_KEY) || ''
}

export function setApiKey(key: string) {
  localStorage.setItem(STORAGE_KEY, key)
}

export function hasApiKey(): boolean {
  return !!getApiKey()
}

interface GenerateOptions {
  idea: string
  platform: string
  shotCount: number
  onChunk: (text: string) => void
}

export async function generateWithDeepSeek({
  idea,
  platform,
  shotCount,
  onChunk,
}: GenerateOptions) {
  const apiKey = getApiKey()
  if (!apiKey) throw new Error('请先配置 DeepSeek API Key')

  const systemPrompt = `你是一个专业的短视频分镜脚本创作助手。用户会给你一个故事想法，你需要生成完整的分镜脚本。

输出格式必须是 JSON，结构如下：
{
  "story": {
    "title": "故事标题",
    "description": "故事描述",
    "genre": "类型（如：悬疑/奇幻/爱情）",
    "tone": "基调（如：紧张、温暖）"
  },
  "characters": [
    {
      "name": "角色名",
      "age": "年龄",
      "personality": "性格特点",
      "appearance": "外貌描述",
      "clothing": "服装描述",
      "speakingStyle": "说话风格"
    }
  ],
  "scenes": [
    {
      "name": "场景名称",
      "location": "地点类型",
      "timeOfDay": "时间",
      "weather": "天气",
      "mood": "氛围",
      "description": "场景描述"
    }
  ],
  "shots": [
    {
      "label": "第X镜",
      "shotNumber": 1,
      "description": "画面描述",
      "dialogue": "台词（可以为空）",
      "cameraMovement": "运镜方式（如：特写、全景、跟拍）",
      "duration": "时长（如：5s）"
    }
  ]
}

要求：
1. 生成 ${shotCount} 个分镜
2. 每个镜头都要有明确的画面描述和运镜方式
3. 台词要自然，符合角色性格
4. 为 ${platform} 平台优化提示词风格
5. 只输出 JSON，不要其他文字`

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: idea },
      ],
      stream: true,
      temperature: 0.7,
    }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error?.message || `API 请求失败: ${response.status}`)
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('无法读取响应流')

  const decoder = new TextDecoder()
  let fullText = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    const chunk = decoder.decode(value, { stream: true })
    const lines = chunk.split('\n').filter(line => line.startsWith('data: '))

    for (const line of lines) {
      const data = line.slice(6)
      if (data === '[DONE]') continue

      try {
        const json = JSON.parse(data)
        const content = json.choices?.[0]?.delta?.content
        if (content) {
          fullText += content
          onChunk(fullText)
        }
      } catch {
        // 忽略解析错误
      }
    }
  }

  // 解析最终的 JSON
  try {
    // 尝试从文本中提取 JSON
    const jsonMatch = fullText.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('未找到有效的 JSON')

    const result = JSON.parse(jsonMatch[0])
    return result
  } catch (e) {
    throw new Error('AI 返回的内容格式不正确，请重试')
  }
}
```

### 2.2 修改 AI Provider 逻辑

**修改文件**：`src/services/aiProviders.ts`

在文件顶部新增导入：
```typescript
import { generateWithDeepSeek, hasApiKey } from './deepseek'
```

修改 `generateStoryboard` 函数（约第 50-57 行）：
```typescript
export async function generateStoryboard({
  provider,
  idea,
  platform,
  shotCount = 10,
}: GenerateStoryboardOptions): Promise<StoryboardResult> {
  // 如果有 API Key 且选的是 deepseek，用真实 API
  if (provider === 'deepseek' && hasApiKey()) {
    try {
      const raw = await generateWithDeepSeek({
        idea,
        platform,
        shotCount,
        onChunk: () => {}, // 流式输出在 store 中处理
      })
      return normalizeResult(raw, platform)
    } catch (e) {
      console.error('DeepSeek API 调用失败，使用 Mock 数据', e)
      // 失败时 fallback 到 mock
    }
  }
  return generateMockStoryboard(idea, shotCount, platform)
}
```

新增 `normalizeResult` 函数（在文件末尾）：
```typescript
function normalizeResult(raw: any, platform: Platform): StoryboardResult {
  // 确保返回格式正确
  const story = {
    title: raw.story?.title || '未命名故事',
    description: raw.story?.description || '',
    genre: raw.story?.genre || '未分类',
    tone: raw.story?.tone || '',
  }

  const characters = (raw.characters || []).map((c: any) => ({
    name: c.name || '未知角色',
    age: c.age || '',
    personality: c.personality || '',
    appearance: c.appearance || '',
    clothing: c.clothing || '',
    speakingStyle: c.speakingStyle || '',
    prompt: '', // 稍后由 buildIdentityPrompt 生成
  }))

  const scenes = (raw.scenes || []).map((s: any) => ({
    name: s.name || '未知场景',
    location: s.location || '',
    timeOfDay: s.timeOfDay || '',
    weather: s.weather || '',
    mood: s.mood || '',
    description: s.description || '',
    imagePrompt: '',
    videoPrompt: '',
  }))

  const shots = (raw.shots || []).map((s: any, i: number) => ({
    label: s.label || `第${i + 1}镜`,
    shotNumber: s.shotNumber || i + 1,
    description: s.description || '',
    dialogue: s.dialogue || '',
    cameraMovement: s.cameraMovement || '',
    duration: s.duration || '5s',
    imagePrompt: '',
    videoPrompt: '',
  }))

  // 为场景和镜头生成提示词
  scenes.forEach(scene => {
    const ctx = {
      shot: { label: '', shotNumber: 0, description: scene.description, dialogue: '', cameraMovement: '全景', duration: '0s' },
      characters,
      scenes,
      relevantScene: scene,
    }
    const prompts = buildPromptForShot(platform, ctx)
    scene.imagePrompt = prompts.imagePrompt
    scene.videoPrompt = prompts.videoPrompt
  })

  shots.forEach(shot => {
    const ctx = {
      shot,
      characters,
      scenes,
      relevantCharacter: characters[0],
      relevantScene: scenes[0],
    }
    const prompts = buildPromptForShot(platform, ctx)
    shot.imagePrompt = prompts.imagePrompt
    shot.videoPrompt = prompts.videoPrompt
  })

  characters.forEach(char => {
    char.prompt = buildIdentityPrompt(char)
  })

  return { story, characters, scenes, shots }
}
```

### 2.3 修改 Store 支持流式输出

**修改文件**：`src/store/useStore.ts`

在文件顶部新增导入：
```typescript
import { generateWithDeepSeek, hasApiKey, getApiKey } from '../services/deepseek'
```

修改 `generateStory` 方法（约第 238-410 行），替换为：
```typescript
generateStory: async (idea: string) => {
  const { selectedModel, selectedPlatform, setAiOutput, setNodes, setEdges } = get()
  const modelName = selectedModel === 'deepseek' ? 'DeepSeek' : 'MiMo'
  setAiOutput(`正在使用 ${modelName} 生成分镜...\n`)

  try {
    // 如果是 deepseek 且有 API Key，用流式 API
    if (selectedModel === 'deepseek' && hasApiKey()) {
      const raw = await generateWithDeepSeek({
        idea,
        platform: selectedPlatform,
        shotCount: 10,
        onChunk: (text) => setAiOutput(`正在生成...\n\n${text}`),
      })

      // 调用 normalizeResult 处理（从 aiProviders 导入）
      const { normalizeResult } = await import('../services/aiProviders')
      const result = normalizeResult(raw, selectedPlatform)

      // 构建节点和边（保持原有逻辑不变）
      buildNodesFromResult(result, setNodes, setEdges, setAiOutput, get)
    } else {
      // Mock 模式
      const { generateStoryboard } = await import('../services/aiProviders')
      const result = await generateStoryboard({
        provider: selectedModel,
        idea,
        platform: selectedPlatform,
        shotCount: 10,
      })
      buildNodesFromResult(result, setNodes, setEdges, setAiOutput, get)
    }
  } catch (e: any) {
    setAiOutput(`生成失败：${e.message || '未知错误'}\n\n请检查 API Key 是否正确，或重试。`)
  }
},
```

注意：需要把构建节点的逻辑提取为独立函数 `buildNodesFromResult`，避免重复代码。如果觉得提取太复杂，也可以直接在两个分支里各写一遍（代码重复但能跑）。

---

## 🔧 第三步：设置界面

### 3.1 新建设置面板组件

**新建文件**：`src/components/SettingsModal.tsx`

```tsx
import { X, Eye, EyeOff, Check } from 'lucide-react'
import { useState, useEffect } from 'react'
import { getApiKey, setApiKey } from '../services/deepseek'
import { useStore } from '../store/useStore'

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const { selectedPlatform, setSelectedPlatform } = useStore()
  const [key, setKey] = useState(getApiKey())
  const [showKey, setShowKey] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    setApiKey(key)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const platforms = ['即梦', '可灵', 'Runway', 'Midjourney', '豆包', '通义万相', 'Stable Diffusion']

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[var(--color-bg-secondary)] rounded-xl border border-[var(--color-border-default)] w-[420px] max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-border-default)]">
          <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">设置</h3>
          <button onClick={onClose} className="p-1 rounded hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)]">
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-5">
          {/* API Key */}
          <div>
            <label className="text-xs font-medium text-[var(--color-text-secondary)] block mb-1.5">
              DeepSeek API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={key}
                onChange={e => setKey(e.target.value)}
                placeholder="sk-..."
                className="w-full bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg px-3 py-2 pr-16 text-xs text-[var(--color-text-primary)] font-mono outline-none focus:border-[var(--color-accent)]"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="p-1 rounded hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)]"
                >
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">
              前往 <a href="https://platform.deepseek.com" target="_blank" className="text-[var(--color-accent)] hover:underline">platform.deepseek.com</a> 获取 API Key
            </p>
          </div>

          {/* Default Platform */}
          <div>
            <label className="text-xs font-medium text-[var(--color-text-secondary)] block mb-1.5">
              默认生成平台
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {platforms.map(p => (
                <button
                  key={p}
                  onClick={() => setSelectedPlatform(p)}
                  className={`px-2 py-1.5 rounded text-[10px] font-medium transition-all ${
                    selectedPlatform === p
                      ? 'bg-[var(--color-accent)] text-white'
                      : 'bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[var(--color-border-default)]">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white text-xs font-medium rounded-lg transition-colors"
          >
            {saved ? <><Check size={14} /> 已保存</> : '保存设置'}
          </button>
        </div>
      </div>
    </div>
  )
}
```

### 3.2 在 TopBar 集成设置按钮

**修改文件**：`src/components/TopBar.tsx`

在组件顶部新增状态：
```typescript
const [showSettings, setShowSettings] = useState(false)
```

在 `return` 的 JSX 中：
1. 导入 SettingsModal：`import { SettingsModal } from './SettingsModal'`
2. 在 TopBar 最后（`</header>` 之前）加入：
```tsx
{showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
```
3. 在顶部工具栏右侧（"设置" 按钮的 onClick 里）：
```tsx
onClick={() => setShowSettings(true)}
```

### 3.3 修改"生成分镜"按钮逻辑

**修改文件**：`src/components/TopBar.tsx`

在 `handleGenerate` 函数开头增加检查：
```typescript
const handleGenerate = () => {
  if (selectedModel === 'deepseek' && !hasApiKey()) {
    setShowSettings(true)  // 没有 API Key 时打开设置面板
    return
  }
  // ...原有逻辑
}
```

别忘了在文件顶部导入：`import { hasApiKey } from '../services/deepseek'`

---

## 🔧 第四步：加载状态优化

### 4.1 在 TopBar 显示生成状态

**修改文件**：`src/components/TopBar.tsx`

从 store 中获取生成状态：
```typescript
const { aiOutput, selectedModel, showSettings, setShowSettings } = useStore()
```

注意：需要在 store 中新增 `isGenerating` 状态来精确控制按钮 loading。

或者简单方案：直接判断 `aiOutput` 是否包含"正在生成"来显示 loading（hack 但快）。

### 4.2 在 BottomPanel 增加打字机效果

**修改文件**：`src/components/BottomPanel.tsx`

在 AI Output 标签页中，给文本容器增加自动滚动：
```tsx
const textRef = useRef<HTMLDivElement>(null)

useEffect(() => {
  if (textRef.current) {
    textRef.current.scrollTop = textRef.current.scrollHeight
  }
}, [aiOutput])
```

---

## 🔧 第五步：角色锁定功能

### 5.1 在 store 中增加角色锁定状态

**修改文件**：`src/store/useStore.ts`

在 `Character` 类型中增加 `locked?: boolean` 字段。

在 `generateStory` 中，生成角色时默认 `locked: true`。

### 5.2 在角色节点中显示锁定状态

**修改文件**：`src/components/nodes/CharacterNode.tsx`

增加一个锁定图标（Lock / Unlock），点击切换锁定状态。

---

## 📌 执行顺序总结

```
1. 修复 TopBar Film 冲突           → 2 分钟
2. 新建 deepseek.ts               → 10 分钟
3. 修改 aiProviders.ts 接入 API    → 10 分钟
4. 新建 SettingsModal.tsx          → 15 分钟
5. 修改 TopBar 集成设置            → 5 分钟
6. 修改 BottomPanel 自动滚动       → 5 分钟
7. 测试整个流程                    → 10 分钟
```

**总计约 50 分钟。**

---

## ⚠️ 注意事项

1. **不要改动现有的 Mock 逻辑**——保留作为 fallback
2. **DeepSeek API Key 只存 localStorage**——不要写到代码里
3. **流式输出用 SSE**——参考 `deepseek.ts` 中的实现
4. **保持现有 UI 风格**——暗色主题，用现有的 CSS 变量
5. **每个步骤做完后测试一下**——确保不 break 现有功能

---

## 🧪 测试清单

- [ ] 修复后 TopBar 不再报错
- [ ] 不填 API Key 时，生成走 Mock 数据
- [ ] 填了 API Key 后，生成走 DeepSeek 真实 API
- [ ] 设置面板能正常打开、保存、关闭
- [ ] 生成时底部面板有 loading 状态
- [ ] 生成结果能正确显示在画布上
- [ ] 导出功能正常工作
