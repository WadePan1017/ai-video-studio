import { useState, useRef, useEffect, useCallback } from 'react'
import { Bot, FileText, Sparkles, Download, Copy, Check, ChevronUp, Table } from 'lucide-react'
import { useStore } from '../store/useStore'
import { exportStoryboardDocx } from '../utils/exportDocx'
import { generateMarkdownExport } from '../utils/exportMarkdown'
import { generateCSVExport } from '../utils/exportCsv'
import { CopyButton } from './CopyButton'
import { StoryboardTable } from './StoryboardTable'

const tabs = [
  { id: 'ai' as const, label: 'AI 输出', icon: Bot },
  { id: 'script' as const, label: '分镜脚本', icon: FileText },
  { id: 'table' as const, label: '分镜表格', icon: Table },
  { id: 'prompts' as const, label: '提示词', icon: Sparkles },
  { id: 'export' as const, label: '导出', icon: Download },
]

export function BottomPanel() {
  const { bottomPanelTab, setBottomPanelTab, aiOutput, nodes, selectedModel } = useStore()
  const modelName = selectedModel === 'deepseek' ? 'DeepSeek' : 'MiMo'
  const [expanded, setExpanded] = useState(true)
  const [copied, setCopied] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight
    }
  }, [aiOutput])

  const handleCopyAll = useCallback(() => {
    navigator.clipboard.writeText(aiOutput)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [aiOutput])

  const shotNodes = nodes.filter(n => n.type === 'shot')

  return (
    <div className={`bg-[var(--color-bg-secondary)] border-t border-[var(--color-border-default)] transition-all duration-300 ${expanded ? 'h-[280px]' : 'h-[40px]'}`}>
      {/* Tab bar */}
      <div className="flex items-center h-10 px-3 border-b border-[var(--color-border-default)]">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => { setBottomPanelTab(tab.id); setExpanded(true) }}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-md transition-colors mr-1
              ${bottomPanelTab === tab.id
                ? 'text-[var(--color-accent)] bg-[var(--color-accent-dim)]'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-hover)]'
              }`}
          >
            <tab.icon size={13} />
            {tab.label}
          </button>
        ))}
        <div className="flex-1" />
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--color-accent-dim)] text-[var(--color-accent)] font-medium mr-2">
          {modelName}
        </span>
        {bottomPanelTab === 'ai' && aiOutput && (
          <button
            onClick={handleCopyAll}
            className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] transition-colors"
          >
            {copied ? <Check size={12} className="text-[var(--color-success)]" /> : <Copy size={12} />}
            {copied ? '已复制' : '复制全部'}
          </button>
        )}
        <button
          onClick={() => setExpanded(!expanded)}
          className="p-1 rounded hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)] transition-colors ml-1"
        >
          <ChevronUp size={14} className={`transition-transform ${expanded ? '' : 'rotate-180'}`} />
        </button>
      </div>

      {/* Content */}
      {expanded && (
        <div ref={contentRef} className="h-[236px] overflow-y-auto p-3">
          {bottomPanelTab === 'ai' && <AiOutputPanel aiOutput={aiOutput} />}
          {bottomPanelTab === 'script' && <ScriptPanel shotNodes={shotNodes} />}
          {bottomPanelTab === 'table' && <StoryboardTable shotNodes={shotNodes} />}
          {bottomPanelTab === 'prompts' && <PromptsPanel shotNodes={shotNodes} />}
          {bottomPanelTab === 'export' && <ExportPanel />}
        </div>
      )}
    </div>
  )
}

function AiOutputPanel({ aiOutput }: { aiOutput: string }) {
  if (!aiOutput) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <Bot size={32} className="text-[var(--color-text-muted)] mb-2" />
        <p className="text-xs text-[var(--color-text-muted)]">点击「生成故事」开始创作</p>
        <p className="text-[10px] text-[var(--color-text-muted)] mt-1">输入一个创意，AI 会自动生成角色、场景和分镜</p>
      </div>
    )
  }

  return (
    <pre className="text-xs text-[var(--color-text-secondary)] whitespace-pre-wrap font-sans leading-relaxed">
      {aiOutput}
    </pre>
  )
}

function ScriptPanel({ shotNodes }: { shotNodes: ReturnType<typeof useStore.getState>['nodes'] }) {
  if (shotNodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <FileText size={32} className="text-[var(--color-text-muted)] mb-2" />
        <p className="text-xs text-[var(--color-text-muted)]">生成故事后会自动创建分镜脚本</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {shotNodes.map((shot, i) => {
        const d = shot.data as Record<string, string>
        return (
          <div key={shot.id} className="p-3 rounded-lg bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)]">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono text-[var(--color-node-shot)] bg-[rgba(34,197,94,0.15)] px-1.5 py-0.5 rounded">
                #{i + 1}
              </span>
              <span className="text-xs font-medium text-[var(--color-text-primary)]">{d.label}</span>
              {d.duration && (
                <span className="text-[10px] text-[var(--color-text-muted)] ml-auto font-mono">{d.duration}</span>
              )}
            </div>
            <p className="text-[11px] text-[var(--color-text-secondary)] mb-1">{d.description}</p>
            {d.dialogue && (
              <p className="text-[11px] text-[var(--color-accent-hover)] italic mb-1">"{d.dialogue}"</p>
            )}
            {d.cameraMovement && (
              <p className="text-[10px] text-[var(--color-text-muted)]">运镜: {d.cameraMovement}</p>
            )}
            {d.imagePrompt && (
              <div className="mt-2 p-2 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border-default)]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] text-[var(--color-text-muted)] uppercase tracking-wider">图片提示词</span>
                  <CopyButton text={d.imagePrompt} label="复制" />
                </div>
                <p className="text-[10px] text-[var(--color-accent-hover)] font-mono leading-relaxed">{d.imagePrompt}</p>
              </div>
            )}
            {d.videoPrompt && (
              <div className="mt-2 p-2 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border-default)]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] text-[var(--color-text-muted)] uppercase tracking-wider">视频提示词</span>
                  <CopyButton text={d.videoPrompt} label="复制" />
                </div>
                <p className="text-[10px] text-[var(--color-accent-hover)] font-mono leading-relaxed">{d.videoPrompt}</p>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function PromptsPanel({ shotNodes }: { shotNodes: ReturnType<typeof useStore.getState>['nodes'] }) {
  if (shotNodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <Sparkles size={32} className="text-[var(--color-text-muted)] mb-2" />
        <p className="text-xs text-[var(--color-text-muted)]">分镜生成后会自动创建提示词</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {shotNodes.map((shot, i) => {
        const d = shot.data as Record<string, string>
        return (
          <div key={shot.id} className="p-3 rounded-lg bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)]">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-mono text-[var(--color-node-shot)] bg-[rgba(34,197,94,0.15)] px-1.5 py-0.5 rounded">
                #{i + 1}
              </span>
              <span className="text-xs font-medium text-[var(--color-text-primary)]">{d.label}</span>
            </div>
            {d.imagePrompt && (
              <div className="mb-2 p-2 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border-default)]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] text-[var(--color-text-muted)] uppercase tracking-wider">图片提示词</span>
                  <CopyButton text={d.imagePrompt} label="复制图片提示词" />
                </div>
                <p className="text-[10px] text-[var(--color-accent-hover)] font-mono leading-relaxed break-all">{d.imagePrompt}</p>
              </div>
            )}
            {d.videoPrompt && (
              <div className="p-2 rounded bg-[var(--color-bg-primary)] border border-[var(--color-border-default)]">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[9px] text-[var(--color-text-muted)] uppercase tracking-wider">视频提示词</span>
                  <CopyButton text={d.videoPrompt} label="复制视频提示词" />
                </div>
                <p className="text-[10px] text-[var(--color-accent-hover)] font-mono leading-relaxed break-all">{d.videoPrompt}</p>
              </div>
            )}
            {!d.imagePrompt && !d.videoPrompt && (
              <p className="text-[10px] text-[var(--color-text-muted)] italic">暂无提示词，请先生成故事</p>
            )}
          </div>
        )
      })}
    </div>
  )
}

function ExportPanel() {
  const { nodes, characters, scenes, aiOutput, selectedPlatform, selectedVideoProvider } = useStore()
  const [copied, setCopied] = useState(false)

  const videoStats = (() => {
    const shotNodes = nodes.filter(n => n.type === 'shot')
    let completed = 0, failed = 0
    shotNodes.forEach(n => {
      const d = n.data as Record<string, string>
      if (d.videoStatus === 'completed') completed++
      else if (d.videoStatus === 'failed') failed++
    })
    return { total: shotNodes.length, completed, failed }
  })()

  const handleExport = (format: string) => {
    let content = ''
    let filename = ''

    if (format === 'markdown') {
      content = generateMarkdownExport(nodes, characters, scenes, aiOutput)
      filename = '分镜脚本.md'
    } else if (format === 'json') {
      content = JSON.stringify({ nodes, characters, scenes, output: aiOutput }, null, 2)
      filename = '项目数据.json'
    } else if (format === 'csv') {
      content = generateCSVExport(nodes)
      filename = '分镜表格.csv'
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleCopyAll = () => {
    const shotNodes = nodes.filter(n => n.type === 'shot')
    const text = shotNodes.map((n, i) => {
      const d = n.data as Record<string, string>
      return `第${i + 1}镜: ${d.description || ''}\n台词: ${d.dialogue || '无'}\n图片提示词: ${d.imagePrompt || '未生成'}\n视频提示词: ${d.videoPrompt || '未生成'}`
    }).join('\n\n')
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="h-full flex flex-col gap-3">
      {/* Video overview */}
      <div className="flex items-center gap-4 px-3 py-2 rounded-lg bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)]">
        <span className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-wider font-medium">视频概览</span>
        <div className="h-3 w-px bg-[var(--color-border-default)]" />
        <span className="text-[10px] text-[var(--color-text-muted)]">
          总镜头 <span className="text-[var(--color-text-secondary)] font-medium">{videoStats.total}</span>
        </span>
        <span className="text-[10px] text-[var(--color-text-muted)]">
          已完成 <span className="text-[var(--color-success)] font-medium">{videoStats.completed}</span>
        </span>
        {videoStats.failed > 0 && (
          <span className="text-[10px] text-[var(--color-text-muted)]">
            失败 <span className="text-[var(--color-danger)] font-medium">{videoStats.failed}</span>
          </span>
        )}
        <span className="text-[10px] text-[var(--color-text-muted)]">
          平台 <span className="text-[var(--color-accent)] font-medium">{selectedVideoProvider}</span>
        </span>
      </div>

      <div className="grid grid-cols-4 gap-3 flex-1">
      <button
        onClick={() => handleExport('markdown')}
        className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] hover:border-[var(--color-accent)] transition-colors"
      >
        <FileText size={24} className="text-[var(--color-accent)]" />
        <span className="text-xs font-medium text-[var(--color-text-primary)]">Markdown</span>
        <span className="text-[10px] text-[var(--color-text-muted)]">完整脚本文档</span>
      </button>
      <button
        onClick={() => handleExport('json')}
        className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] hover:border-[var(--color-accent)] transition-colors"
      >
        <Download size={24} className="text-[var(--color-node-scene)]" />
        <span className="text-xs font-medium text-[var(--color-text-primary)]">JSON</span>
        <span className="text-[10px] text-[var(--color-text-muted)]">结构化数据</span>
      </button>
      <button
        onClick={() => handleExport('csv')}
        className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] hover:border-[var(--color-accent)] transition-colors"
      >
        <Sparkles size={24} className="text-[var(--color-node-shot)]" />
        <span className="text-xs font-medium text-[var(--color-text-primary)]">CSV 表格</span>
        <span className="text-[10px] text-[var(--color-text-muted)]">分镜数据表</span>
      </button>
      <button
        onClick={() => exportStoryboardDocx({ nodes, characters, scenes, platform: selectedPlatform })}
        className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-[var(--color-accent-dim)] border border-[var(--color-accent)]/30 hover:border-[var(--color-accent)] transition-colors"
      >
        <FileText size={24} className="text-[var(--color-accent)]" />
        <span className="text-xs font-medium text-[var(--color-accent)]">DOCX</span>
        <span className="text-[10px] text-[var(--color-text-muted)]">Word 文档</span>
      </button>
      <div className="col-span-4">
        <button
          onClick={handleCopyAll}
          className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/30 hover:bg-[var(--color-accent)]/20 transition-colors"
        >
          {copied ? <Check size={16} className="text-[var(--color-success)]" /> : <Copy size={16} className="text-[var(--color-accent)]" />}
          <span className="text-xs font-medium text-[var(--color-accent)]">
            {copied ? '已复制到剪贴板' : '复制所有提示词'}
          </span>
        </button>
      </div>
      </div>
    </div>
  )
}
