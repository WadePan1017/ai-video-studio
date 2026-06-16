import { useState } from 'react'
import { X, RotateCcw, Copy, Check, Film, Loader2 } from 'lucide-react'
import { useStore } from '../store/useStore'
import type { VideoStatus } from '../types'

interface VideoPreviewModalProps {
  open: boolean
  shotId: string
  shotLabel: string
  videoStatus: VideoStatus
  videoUrl?: string
  videoProvider?: string
  videoPrompt?: string
  onClose: () => void
}

export function VideoPreviewModal({
  open,
  shotId,
  shotLabel,
  videoStatus,
  videoUrl,
  videoProvider,
  videoPrompt,
  onClose,
}: VideoPreviewModalProps) {
  const { generateShotVideo } = useStore()
  const [copied, setCopied] = useState(false)

  if (!open) return null

  const isMockUrl = videoUrl?.includes('mock-') || videoUrl?.includes('example.com')

  const handleCopyPrompt = () => {
    if (videoPrompt) {
      navigator.clipboard.writeText(videoPrompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    }
  }

  const handleRetry = () => {
    generateShotVideo(shotId)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-[560px] max-h-[80vh] bg-[var(--color-bg-elevated)] border border-[var(--color-border-default)] rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border-default)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--color-node-shot)]/20 flex items-center justify-center">
              <Film size={18} className="text-[var(--color-node-shot)]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{shotLabel}</h3>
              <div className="flex items-center gap-2 mt-0.5">
                <StatusBadge status={videoStatus} />
                {videoProvider && (
                  <span className="text-[10px] text-[var(--color-text-muted)]">{videoProvider}</span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Preview area */}
        <div className="px-5 py-4">
          {videoStatus === 'generating' ? (
            <div className="h-[240px] rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] flex flex-col items-center justify-center">
              <Loader2 size={32} className="text-[var(--color-warning)] animate-spin mb-3" />
              <p className="text-xs text-[var(--color-text-secondary)]">视频生成中...</p>
              <p className="text-[10px] text-[var(--color-text-muted)] mt-1">预计需要几秒钟</p>
            </div>
          ) : videoStatus === 'completed' && videoUrl && !isMockUrl ? (
            <video
              src={videoUrl}
              controls
              className="w-full h-[240px] rounded-xl bg-black object-contain"
            />
          ) : videoStatus === 'completed' ? (
            <div className="h-[240px] rounded-xl bg-gradient-to-br from-[var(--color-bg-tertiary)] to-[var(--color-bg-primary)] border border-[var(--color-border-default)] flex flex-col items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-5">
                <div className="absolute top-4 left-4 w-20 h-20 border border-[var(--color-node-shot)] rounded-lg rotate-12" />
                <div className="absolute bottom-6 right-8 w-16 h-16 border border-[var(--color-node-shot)] rounded-lg -rotate-6" />
                <div className="absolute top-1/2 left-1/3 w-24 h-24 border border-[var(--color-node-shot)] rounded-lg rotate-3" />
              </div>
              <Film size={40} className="text-[var(--color-node-shot)] mb-3 relative z-10" />
              <p className="text-sm font-medium text-[var(--color-text-primary)] relative z-10">模拟视频已生成</p>
              <p className="text-[11px] text-[var(--color-text-muted)] mt-1 relative z-10">
                {videoProvider && `${videoProvider} · `}接入真实 API 后可在此预览
              </p>
            </div>
          ) : videoStatus === 'failed' ? (
            <div className="h-[240px] rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-danger)]/20 flex flex-col items-center justify-center">
              <p className="text-sm text-[var(--color-danger)] mb-2">生成失败</p>
              <p className="text-[11px] text-[var(--color-text-muted)]">请检查提示词后重试</p>
            </div>
          ) : (
            <div className="h-[240px] rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] flex flex-col items-center justify-center">
              <Film size={32} className="text-[var(--color-text-muted)] mb-2" />
              <p className="text-xs text-[var(--color-text-muted)]">尚未生成视频</p>
            </div>
          )}
        </div>

        {/* Video prompt */}
        {videoPrompt && (
          <div className="px-5 pb-4">
            <div className="p-3 rounded-xl bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-wider">视频提示词</span>
                <button
                  onClick={handleCopyPrompt}
                  className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] text-[var(--color-text-muted)] hover:text-[var(--color-accent)] hover:bg-[var(--color-accent-dim)] transition-colors"
                >
                  {copied ? <Check size={10} className="text-[var(--color-success)]" /> : <Copy size={10} />}
                  {copied ? '已复制' : '复制'}
                </button>
              </div>
              <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">{videoPrompt}</p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[var(--color-border-default)]">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-hover)] transition-colors"
          >
            关闭
          </button>
          {(videoStatus === 'completed' || videoStatus === 'failed') && (
            <button
              onClick={handleRetry}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-xs text-white font-medium transition-colors"
            >
              <RotateCcw size={12} />
              重新生成
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: VideoStatus }) {
  const config: Record<VideoStatus, { label: string; bg: string; text: string }> = {
    idle: { label: '未生成', bg: 'bg-[var(--color-bg-tertiary)]', text: 'text-[var(--color-text-muted)]' },
    generating: { label: '生成中', bg: 'bg-[rgba(245,158,11,0.15)]', text: 'text-[var(--color-warning)]' },
    completed: { label: '已完成', bg: 'bg-[rgba(34,197,94,0.15)]', text: 'text-[var(--color-success)]' },
    failed: { label: '失败', bg: 'bg-[rgba(239,68,68,0.15)]', text: 'text-[var(--color-danger)]' },
  }
  const c = config[status]
  return (
    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${c.bg} ${c.text}`}>
      {status === 'generating' && <Loader2 size={9} className="inline animate-spin mr-0.5" />}
      {c.label}
    </span>
  )
}
