import {
  Save, Download, Sparkles, Plus, FileText,
  Wand2, ChevronDown, Bot, Settings, Video, Check
} from 'lucide-react'
import { useStore, type AIProvider } from '../store/useStore'
import { PLATFORMS, type VideoProvider } from '../types'
import { exportStoryboardDocx } from '../utils/exportDocx'
import { generateMarkdownExport } from '../utils/exportMarkdown'
import { SettingsModal } from './SettingsModal'
import { useState, useRef, useEffect } from 'react'

export function TopBar() {
  const {
    currentProjectId, saveCurrentProject, generateStory,
    nodes, characters, scenes, aiOutput,
    setLeftSidebarTab, setBottomPanelTab,
    selectedPlatform, setSelectedPlatform,
    selectedModel, setSelectedModel,
    mimoApiKey, deepSeekApiKey, isGenerating,
    selectedVideoProvider, setSelectedVideoProvider,
    saveStatus,
  } = useStore()

  const [showStoryInput, setShowStoryInput] = useState(false)
  const [storyIdea, setStoryIdea] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const exportRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setShowExportMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  const handleGenerate = () => {
    if (storyIdea.trim()) {
      generateStory(storyIdea.trim())
      setStoryIdea('')
      setShowStoryInput(false)
      setBottomPanelTab('ai')
    }
  }

  const handleExportMarkdown = () => {
    const markdown = generateMarkdownExport(nodes, characters, scenes, aiOutput, selectedPlatform)
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '分镜脚本.md'
    a.click()
    URL.revokeObjectURL(url)
    setShowExportMenu(false)
  }

  const handleExportJSON = () => {
    const data = { nodes, characters, scenes, output: aiOutput }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '项目数据.json'
    a.click()
    URL.revokeObjectURL(url)
    setShowExportMenu(false)
  }

  const handleExportPrompts = () => {
    const shotNodes = nodes.filter(n => n.type === 'shot')
    const prompts = shotNodes.map((n, i) => {
      const d = n.data as Record<string, string>
      return `## 第${i + 1}镜 - ${d.label || ''}\n\n${d.description || ''}\n\n### 图片提示词\n${d.imagePrompt || '未生成'}\n\n### 视频提示词\n${d.videoPrompt || '未生成'}\n\n### 台词\n${d.dialogue || '无'}\n\n---\n`
    }).join('\n')

    const header = `# 提示词导出\n\n平台: ${selectedPlatform}\n导出时间: ${new Date().toLocaleString('zh-CN')}\n\n---\n\n`
    const blob = new Blob([header + prompts], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `提示词_${selectedPlatform}.md`
    a.click()
    URL.revokeObjectURL(url)
    setShowExportMenu(false)
  }

  const handleExportDocx = () => {
    exportStoryboardDocx({ nodes, characters, scenes, platform: selectedPlatform })
    setShowExportMenu(false)
  }

  return (
    <div className="h-12 bg-[var(--color-bg-secondary)] border-b border-[var(--color-border-default)] flex items-center px-4 gap-2 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 mr-4">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--color-accent)] to-[var(--color-node-prompt)] flex items-center justify-center">
          <Film size={16} className="text-white" />
        </div>
        <span className="text-sm font-bold text-[var(--color-text-primary)]">AI Studio</span>
      </div>

      <div className="h-6 w-px bg-[var(--color-border-default)]" />

      {/* Actions */}
      <button
        onClick={() => { setLeftSidebarTab('projects'); setShowStoryInput(!showStoryInput) }}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-tertiary)] hover:bg-[var(--color-bg-hover)] text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors border border-[var(--color-border-default)]"
      >
        <Plus size={14} />
        新建项目
      </button>

      <div className="relative">
        <button
          onClick={() => setShowStoryInput(!showStoryInput)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-xs text-white font-medium transition-colors"
        >
          <Wand2 size={14} />
          生成故事
          <ChevronDown size={12} />
        </button>

        {showStoryInput && (
          <div className="absolute top-full left-0 mt-2 w-[400px] bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl shadow-2xl p-4 z-50">
            <h4 className="text-xs font-semibold text-[var(--color-text-primary)] mb-2 flex items-center gap-2">
              <Sparkles size={14} className="text-[var(--color-accent)]" />
              输入你的故事创意
            </h4>
            <textarea
              value={storyIdea}
              onChange={e => setStoryIdea(e.target.value)}
              placeholder="例如：一个普通男生突然发现自己可以看到别人头顶的倒计时..."
              className="w-full h-24 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg p-3 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent)] resize-none"
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-2">
              <button
                onClick={() => setShowStoryInput(false)}
                className="px-3 py-1.5 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleGenerate}
                disabled={!storyIdea.trim() || isGenerating}
                className="px-4 py-1.5 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-xs text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    生成中...
                  </>
                ) : '开始生成'}
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={() => { setBottomPanelTab('ai'); }}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-tertiary)] hover:bg-[var(--color-bg-hover)] text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors border border-[var(--color-border-default)]"
      >
        <FileText size={14} />
        分镜脚本
      </button>

      <div className="flex-1" />

      {/* AI Model selector */}
      <div className="flex items-center gap-1.5">
        <Bot size={14} className="text-[var(--color-text-muted)]" />
        <select
          value={selectedModel}
          onChange={e => setSelectedModel(e.target.value as AIProvider)}
          className="bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg px-2 py-1.5 text-xs text-[var(--color-text-secondary)] outline-none cursor-pointer"
        >
          <option value="deepseek">DeepSeek</option>
          <option value="mimo">MiMo</option>
        </select>
        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${
          (selectedModel === 'deepseek' && deepSeekApiKey) || (selectedModel === 'mimo' && mimoApiKey)
            ? 'bg-[rgba(34,197,94,0.15)] text-[var(--color-success)]'
            : 'bg-[var(--color-bg-tertiary)] text-[var(--color-text-muted)]'
        }`}>
          {(selectedModel === 'deepseek' && deepSeekApiKey) || (selectedModel === 'mimo' && mimoApiKey) ? '已配置' : '未配置'}
        </span>
      </div>

      <div className="h-6 w-px bg-[var(--color-border-default)]" />

      {/* Platform selector */}
      <select
        value={selectedPlatform}
        onChange={e => setSelectedPlatform(e.target.value as typeof selectedPlatform)}
        className="bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg px-2 py-1.5 text-xs text-[var(--color-text-secondary)] outline-none cursor-pointer"
      >
        {PLATFORMS.map(p => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>

      <div className="h-6 w-px bg-[var(--color-border-default)]" />

      {/* Video platform selector */}
      <div className="flex items-center gap-1.5">
        <Video size={14} className="text-[var(--color-text-muted)]" />
        <select
          value={selectedVideoProvider}
          onChange={e => setSelectedVideoProvider(e.target.value as VideoProvider)}
          className="bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg px-2 py-1.5 text-xs text-[var(--color-text-secondary)] outline-none cursor-pointer"
        >
          <option value="runway">Runway</option>
          <option value="kling">Kling</option>
          <option value="jimeng">即梦</option>
          <option value="fal">fal</option>
        </select>
      </div>

      <div className="h-6 w-px bg-[var(--color-border-default)]" />

      {/* Export */}
      <div className="relative" ref={exportRef}>
        <button
          onClick={() => setShowExportMenu(!showExportMenu)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-tertiary)] hover:bg-[var(--color-bg-hover)] text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors border border-[var(--color-border-default)]"
        >
          <Download size={14} />
          导出
        </button>
        {showExportMenu && (
          <div className="absolute top-full right-0 mt-2 w-52 bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-xl shadow-2xl overflow-hidden z-50">
            <button
              onClick={handleExportMarkdown}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              <FileText size={14} />
              导出 Markdown
            </button>
            <button
              onClick={handleExportJSON}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              <Download size={14} />
              导出 JSON
            </button>
            <button
              onClick={handleExportPrompts}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              <Sparkles size={14} />
              导出提示词
            </button>
            <div className="border-t border-[var(--color-border-default)]" />
            <button
              onClick={handleExportDocx}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-[var(--color-accent)] hover:bg-[var(--color-accent-dim)] transition-colors font-medium"
            >
              <FileText size={14} />
              导出 DOCX
            </button>
          </div>
        )}
      </div>

      {/* Save */}
      <button
        onClick={saveCurrentProject}
        disabled={!currentProjectId || saveStatus === 'saving'}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-xs text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {saveStatus === 'saving' ? (
          <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : saveStatus === 'saved' ? (
          <Check size={14} />
        ) : (
          <Save size={14} />
        )}
        {saveStatus === 'saving' ? '保存中' : saveStatus === 'saved' ? '已保存' : '保存'}
      </button>

      <button
        onClick={() => setShowSettings(true)}
        className="p-1.5 rounded-lg hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
        title="设置"
      >
        <Settings size={16} />
      </button>

      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  )
}

function Film({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
      <line x1="7" y1="2" x2="7" y2="22" />
      <line x1="17" y1="2" x2="17" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="2" y1="7" x2="7" y2="7" />
      <line x1="2" y1="17" x2="7" y2="17" />
      <line x1="17" y1="17" x2="22" y2="17" />
      <line x1="17" y1="7" x2="22" y2="7" />
    </svg>
  )
}
