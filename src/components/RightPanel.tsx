import { X, Copy, Check, Play, RotateCcw, Eye, Loader2, Film } from 'lucide-react'
import { useStore } from '../store/useStore'
import { useState } from 'react'
import { VideoPreviewModal } from './VideoPreviewModal'
import type { VideoStatus } from '../types'

const videoStatusConfig: Record<VideoStatus, { label: string; color: string; bg: string }> = {
  idle: { label: '未生成', color: 'text-[var(--color-text-muted)]', bg: 'bg-[var(--color-bg-tertiary)]' },
  generating: { label: '生成中', color: 'text-[var(--color-warning)]', bg: 'bg-[rgba(245,158,11,0.15)]' },
  completed: { label: '已完成', color: 'text-[var(--color-success)]', bg: 'bg-[rgba(34,197,94,0.15)]' },
  failed: { label: '失败', color: 'text-[var(--color-danger)]', bg: 'bg-[rgba(239,68,68,0.15)]' },
}

export function RightPanel() {
  const { nodes, selectedNodeId, updateNodeData, setSelectedNode, deleteNode, generateShotVideo } = useStore()
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [showVideoPreview, setShowVideoPreview] = useState(false)

  const selectedNode = nodes.find(n => n.id === selectedNodeId)

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 1500)
  }

  if (!selectedNode) {
    return (
      <div className="w-[300px] h-full bg-[var(--color-bg-secondary)] border-l border-[var(--color-border-default)] flex flex-col items-center justify-center shrink-0">
        <div className="text-center px-6">
          <div className="w-12 h-12 rounded-xl bg-[var(--color-bg-tertiary)] flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">🎯</span>
          </div>
          <p className="text-xs text-[var(--color-text-muted)] mb-1">点击画布上的节点</p>
          <p className="text-[10px] text-[var(--color-text-muted)]">编辑属性和提示词</p>
        </div>
      </div>
    )
  }

  const data = selectedNode.data as Record<string, string>

  const basicFields: Array<{ key: string; label: string; type?: 'text' | 'textarea' | 'copy' }> = (() => {
    switch (selectedNode.type) {
      case 'story':
        return [
          { key: 'label', label: '标题' },
          { key: 'description', label: '描述', type: 'textarea' },
          { key: 'genre', label: '类型' },
          { key: 'tone', label: '基调' },
        ]
      case 'character':
        return [
          { key: 'label', label: '姓名' },
          { key: 'age', label: '年龄' },
          { key: 'personality', label: '性格', type: 'textarea' },
          { key: 'appearance', label: '外貌', type: 'textarea' },
          { key: 'clothing', label: '服装', type: 'textarea' },
          { key: 'speakingStyle', label: '说话风格', type: 'textarea' },
          { key: 'prompt', label: '角色提示词', type: 'copy' },
        ]
      case 'scene':
        return [
          { key: 'label', label: '场景名称' },
          { key: 'location', label: '位置' },
          { key: 'timeOfDay', label: '时间' },
          { key: 'weather', label: '天气' },
          { key: 'mood', label: '氛围' },
          { key: 'description', label: '描述', type: 'textarea' },
          { key: 'imagePrompt', label: '图片提示词', type: 'copy' },
          { key: 'videoPrompt', label: '视频提示词', type: 'copy' },
        ]
      case 'shot':
        return [
          { key: 'label', label: '镜头名称' },
          { key: 'shotNumber', label: '镜头序号' },
          { key: 'description', label: '画面描述', type: 'textarea' },
          { key: 'dialogue', label: '台词', type: 'textarea' },
          { key: 'cameraMovement', label: '运镜方式' },
          { key: 'duration', label: '时长' },
          { key: 'imagePrompt', label: '图片提示词', type: 'copy' },
          { key: 'videoPrompt', label: '视频提示词', type: 'copy' },
        ]
      default:
        return []
    }
  })()

  const typeLabels: Record<string, string> = {
    story: '故事节点',
    character: '角色节点',
    scene: '场景节点',
    shot: '分镜节点',
    prompt: '提示词节点',
  }

  const typeColors: Record<string, string> = {
    story: 'bg-[var(--color-node-story)]',
    character: 'bg-[var(--color-node-character)]',
    scene: 'bg-[var(--color-node-scene)]',
    shot: 'bg-[var(--color-node-shot)]',
    prompt: 'bg-[var(--color-node-prompt)]',
  }

  const videoStatus: VideoStatus = (data.videoStatus as VideoStatus) || 'idle'
  const statusInfo = videoStatusConfig[videoStatus]

  return (
    <div className="w-[300px] h-full bg-[var(--color-bg-secondary)] border-l border-[var(--color-border-default)] flex flex-col shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-[var(--color-border-default)]">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${typeColors[selectedNode.type || '']}`} />
          <span className="text-xs font-semibold text-[var(--color-text-primary)]">
            {typeLabels[selectedNode.type || ''] || '节点'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => deleteNode(selectedNode.id)}
            className="p-1 rounded hover:bg-[var(--color-danger)]/20 text-[var(--color-text-muted)] hover:text-[var(--color-danger)] transition-colors"
            title="删除节点"
          >
            <X size={14} />
          </button>
          <button
            onClick={() => setSelectedNode(null)}
            className="p-1 rounded hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Fields */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {basicFields.map(field => (
          <div key={field.key}>
            <label className="text-[10px] font-medium text-[var(--color-text-muted)] uppercase tracking-wider mb-1 block">
              {field.label}
            </label>
            {field.type === 'textarea' ? (
              <textarea
                value={data[field.key] || ''}
                onChange={e => updateNodeData(selectedNode.id, { [field.key]: e.target.value })}
                className="w-full h-20 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg p-2 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent)] resize-none"
              />
            ) : field.type === 'copy' ? (
              <div className="relative">
                <textarea
                  value={data[field.key] || ''}
                  onChange={e => updateNodeData(selectedNode.id, { [field.key]: e.target.value })}
                  className="w-full h-16 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg p-2 pr-8 text-xs text-[var(--color-accent-hover)] font-mono outline-none focus:border-[var(--color-accent)] resize-none"
                />
                <button
                  onClick={() => handleCopy(data[field.key] || '', field.key)}
                  className="absolute top-2 right-2 p-1 rounded hover:bg-[var(--color-bg-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
                  title="复制"
                >
                  {copiedField === field.key ? <Check size={12} className="text-[var(--color-success)]" /> : <Copy size={12} />}
                </button>
              </div>
            ) : (
              <input
                type="text"
                value={data[field.key] || ''}
                onChange={e => updateNodeData(selectedNode.id, { [field.key]: e.target.value })}
                className="w-full bg-[var(--color-bg-tertiary)] border border-[var(--color-border-default)] rounded-lg px-2 py-1.5 text-xs text-[var(--color-text-primary)] outline-none focus:border-[var(--color-accent)]"
              />
            )}
          </div>
        ))}

        {/* Video generation section for shot nodes */}
        {selectedNode.type === 'shot' && (
          <div className="border-t border-[var(--color-border-default)] pt-3">
            <div className="flex items-center gap-2 mb-3">
              <Film size={14} className="text-[var(--color-node-shot)]" />
              <span className="text-[10px] font-medium text-[var(--color-text-muted)] uppercase tracking-wider">视频生成</span>
            </div>

            <div className={`p-3 rounded-xl ${statusInfo.bg} border border-[var(--color-border-default)]`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-xs font-medium ${statusInfo.color}`}>
                  {videoStatus === 'generating' && <Loader2 size={12} className="inline animate-spin mr-1" />}
                  {statusInfo.label}
                </span>
                {data.videoProvider && (
                  <span className="text-[10px] text-[var(--color-text-muted)]">{data.videoProvider}</span>
                )}
              </div>

              {data.videoTaskId && (
                <p className="text-[9px] text-[var(--color-text-muted)] mb-2 font-mono">
                  Task: {data.videoTaskId}
                </p>
              )}

              <div className="flex items-center gap-2">
                {videoStatus === 'idle' && (
                  <button
                    onClick={() => generateShotVideo(selectedNode.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[10px] text-white font-medium transition-colors"
                  >
                    <Play size={10} />
                    生成视频
                  </button>
                )}
                {videoStatus === 'generating' && (
                  <span className="flex items-center gap-1.5 text-[10px] text-[var(--color-warning)]">
                    <Loader2 size={10} className="animate-spin" />
                    生成中...
                  </span>
                )}
                {videoStatus === 'completed' && (
                  <>
                    <button
                      onClick={() => setShowVideoPreview(true)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[rgba(34,197,94,0.15)] hover:bg-[rgba(34,197,94,0.25)] text-[10px] text-[var(--color-success)] font-medium transition-colors"
                    >
                      <Eye size={10} />
                      预览
                    </button>
                    <button
                      onClick={() => generateShotVideo(selectedNode.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-tertiary)] hover:bg-[var(--color-bg-hover)] text-[10px] text-[var(--color-text-muted)] transition-colors"
                    >
                      <RotateCcw size={10} />
                      重试
                    </button>
                  </>
                )}
                {videoStatus === 'failed' && (
                  <>
                    <button
                      onClick={() => generateShotVideo(selectedNode.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[rgba(239,68,68,0.15)] hover:bg-[rgba(239,68,68,0.25)] text-[10px] text-[var(--color-danger)] font-medium transition-colors"
                    >
                      <RotateCcw size={10} />
                      重试
                    </button>
                    {data.videoError && (
                      <p className="text-[9px] text-[var(--color-danger)] mt-1.5 break-all">{data.videoError}</p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Video preview modal */}
      {showVideoPreview && selectedNode.type === 'shot' && (
        <VideoPreviewModal
          open={true}
          shotId={selectedNode.id}
          shotLabel={data.label || ''}
          videoStatus={videoStatus}
          videoUrl={data.videoUrl}
          videoProvider={data.videoProvider}
          videoPrompt={data.videoPrompt}
          onClose={() => setShowVideoPreview(false)}
        />
      )}
    </div>
  )
}
