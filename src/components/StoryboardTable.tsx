import { useState, useMemo } from 'react'
import { Table, Play, RotateCcw, Eye, Loader2, PlayCircle, RefreshCw } from 'lucide-react'
import { useStore } from '../store/useStore'
import { CopyButton } from './CopyButton'
import { VideoPreviewModal } from './VideoPreviewModal'
import type { AppNode, VideoStatus } from '../types'

interface StoryboardTableProps {
  shotNodes: AppNode[]
}

const fields = [
  { key: 'label', label: '镜头名称', width: 'w-[100px]' },
  { key: 'description', label: '画面描述', width: 'w-[200px]' },
  { key: 'dialogue', label: '台词', width: 'w-[160px]' },
  { key: 'cameraMovement', label: '运镜方式', width: 'w-[140px]' },
  { key: 'duration', label: '时长', width: 'w-[60px]' },
  { key: 'imagePrompt', label: '图片提示词', width: 'w-[240px]' },
  { key: 'videoPrompt', label: '视频提示词', width: 'w-[240px]' },
]

const videoStatusConfig: Record<VideoStatus, { label: string; color: string }> = {
  idle: { label: '未生成', color: 'text-[var(--color-text-muted)]' },
  generating: { label: '生成中', color: 'text-[var(--color-warning)]' },
  completed: { label: '已完成', color: 'text-[var(--color-success)]' },
  failed: { label: '失败', color: 'text-[var(--color-danger)]' },
}

export function StoryboardTable({ shotNodes }: StoryboardTableProps) {
  const {
    updateNodeData, setSelectedNode, generateShotVideo,
    generateAllShotVideos, retryFailedShotVideos,
    isBatchGeneratingVideo, batchVideoProgress,
  } = useStore()
  const [previewShot, setPreviewShot] = useState<AppNode | null>(null)

  const videoStats = useMemo(() => {
    let idle = 0, generating = 0, completed = 0, failed = 0
    shotNodes.forEach(n => {
      const d = n.data as Record<string, string>
      const s = (d.videoStatus as VideoStatus) || 'idle'
      if (s === 'idle') idle++
      else if (s === 'generating') generating++
      else if (s === 'completed') completed++
      else if (s === 'failed') failed++
    })
    return { total: shotNodes.length, idle, generating, completed, failed }
  }, [shotNodes])

  const handleCellEdit = (nodeId: string, field: string, value: string) => {
    updateNodeData(nodeId, { [field]: value })
  }

  const handleRowClick = (nodeId: string) => {
    setSelectedNode(nodeId)
  }

  if (shotNodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center">
        <Table size={32} className="text-[var(--color-text-muted)] mb-2" />
        <p className="text-xs text-[var(--color-text-muted)]">生成故事后会自动创建分镜表格</p>
      </div>
    )
  }

  const previewData = previewShot?.data as Record<string, string> | undefined

  return (
    <>
      {/* Batch operation bar */}
      <div className="flex items-center gap-3 px-3 py-2 border-b border-[var(--color-border-default)] bg-[var(--color-bg-tertiary)]/50">
        <div className="flex items-center gap-2">
          <button
            onClick={generateAllShotVideos}
            disabled={isBatchGeneratingVideo || videoStats.idle === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-[10px] text-white font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isBatchGeneratingVideo ? <Loader2 size={12} className="animate-spin" /> : <PlayCircle size={12} />}
            生成全部视频
          </button>
          <button
            onClick={retryFailedShotVideos}
            disabled={isBatchGeneratingVideo || videoStats.failed === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-bg-tertiary)] hover:bg-[var(--color-bg-hover)] text-[10px] text-[var(--color-text-secondary)] border border-[var(--color-border-default)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={12} />
            重试失败
          </button>
        </div>

        <div className="h-4 w-px bg-[var(--color-border-default)]" />

        <div className="flex items-center gap-3 text-[10px]">
          <span className="text-[var(--color-text-muted)]">
            总计 <span className="text-[var(--color-text-secondary)] font-medium">{videoStats.total}</span>
          </span>
          <span className="text-[var(--color-text-muted)]">
            已完成 <span className="text-[var(--color-success)] font-medium">{videoStats.completed}</span>
          </span>
          {videoStats.generating > 0 && (
            <span className="text-[var(--color-text-muted)]">
              生成中 <span className="text-[var(--color-warning)] font-medium">{videoStats.generating}</span>
            </span>
          )}
          {videoStats.failed > 0 && (
            <span className="text-[var(--color-text-muted)]">
              失败 <span className="text-[var(--color-danger)] font-medium">{videoStats.failed}</span>
            </span>
          )}
        </div>

        {isBatchGeneratingVideo && (
          <div className="flex-1 max-w-[200px]">
            <div className="h-1.5 bg-[var(--color-bg-tertiary)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--color-accent)] rounded-full transition-all duration-300"
                style={{ width: `${batchVideoProgress.total > 0 ? ((batchVideoProgress.completed + batchVideoProgress.failed) / batchVideoProgress.total) * 100 : 0}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="h-full overflow-auto">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="sticky top-0 z-10">
              <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider bg-[var(--color-bg-tertiary)] border-b border-[var(--color-border-default)] w-[40px]">
                镜号
              </th>
              {fields.map(f => (
                <th key={f.key} className={`px-2 py-1.5 text-left text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider bg-[var(--color-bg-tertiary)] border-b border-[var(--color-border-default)] ${f.width}`}>
                  {f.label}
                </th>
              ))}
              <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider bg-[var(--color-bg-tertiary)] border-b border-[var(--color-border-default)] w-[80px]">
                视频状态
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider bg-[var(--color-bg-tertiary)] border-b border-[var(--color-border-default)] w-[120px]">
                视频操作
              </th>
              <th className="px-2 py-1.5 text-left text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wider bg-[var(--color-bg-tertiary)] border-b border-[var(--color-border-default)] w-[100px]">
                复制
              </th>
            </tr>
          </thead>
          <tbody>
            {shotNodes.map((shot, i) => {
              const d = shot.data as Record<string, string>
              const videoStatus: VideoStatus = (d.videoStatus as VideoStatus) || 'idle'
              const statusInfo = videoStatusConfig[videoStatus]

              return (
                <tr
                  key={shot.id}
                  className="hover:bg-[var(--color-bg-hover)] cursor-pointer transition-colors border-b border-[var(--color-border-default)]"
                  onClick={() => handleRowClick(shot.id)}
                >
                  <td className="px-2 py-1.5 font-mono text-[var(--color-node-shot)] align-top">
                    #{i + 1}
                  </td>
                  {fields.map(f => (
                    <td key={f.key} className="px-2 py-1.5 align-top">
                      <div
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={e => handleCellEdit(shot.id, f.key, e.currentTarget.textContent || '')}
                        className="min-h-[20px] max-h-[80px] overflow-y-auto px-1 py-0.5 rounded hover:bg-[var(--color-bg-elevated)] focus:bg-[var(--color-bg-elevated)] focus:outline-1 focus:outline-[var(--color-accent)] whitespace-pre-wrap break-words text-[var(--color-text-secondary)] outline-none"
                      >
                        {d[f.key] || ''}
                      </div>
                    </td>
                  ))}
                  <td className="px-2 py-1.5 align-top">
                    <span className={`text-[10px] font-medium ${statusInfo.color}`}>
                      {videoStatus === 'generating' && (
                        <Loader2 size={10} className="inline animate-spin mr-1" />
                      )}
                      {statusInfo.label}
                    </span>
                    {d.videoProvider && (
                      <span className="text-[9px] text-[var(--color-text-muted)] block">{d.videoProvider}</span>
                    )}
                  </td>
                  <td className="px-2 py-1.5 align-top">
                    {videoStatus === 'idle' && (
                      <button
                        onClick={e => { e.stopPropagation(); generateShotVideo(shot.id) }}
                        className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-[var(--color-accent)] bg-[var(--color-accent-dim)] hover:bg-[var(--color-accent)]/20 transition-colors"
                      >
                        <Play size={10} />
                        生成视频
                      </button>
                    )}
                    {videoStatus === 'generating' && (
                      <span className="flex items-center gap-1 text-[10px] text-[var(--color-warning)]">
                        <Loader2 size={10} className="animate-spin" />
                        生成中...
                      </span>
                    )}
                    {videoStatus === 'completed' && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={e => { e.stopPropagation(); setPreviewShot(shot) }}
                          className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-[var(--color-success)] bg-[rgba(34,197,94,0.1)] hover:bg-[rgba(34,197,94,0.2)] transition-colors"
                        >
                          <Eye size={10} />
                          预览
                        </button>
                        <button
                          onClick={e => { e.stopPropagation(); generateShotVideo(shot.id) }}
                          className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-[var(--color-text-muted)] hover:bg-[var(--color-bg-hover)] transition-colors"
                        >
                          <RotateCcw size={10} />
                          重试
                        </button>
                      </div>
                    )}
                    {videoStatus === 'failed' && (
                      <div>
                        <button
                          onClick={e => { e.stopPropagation(); generateShotVideo(shot.id) }}
                          className="flex items-center gap-1 px-2 py-1 rounded text-[10px] text-[var(--color-danger)] bg-[rgba(239,68,68,0.1)] hover:bg-[rgba(239,68,68,0.2)] transition-colors"
                        >
                          <RotateCcw size={10} />
                          重试
                        </button>
                        {d.videoError && (
                          <p className="text-[9px] text-[var(--color-danger)] mt-1 max-w-[150px] break-all leading-tight">{d.videoError}</p>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-1.5 align-top">
                    <div className="flex items-center gap-1 flex-wrap">
                      <CopyButton text={d.imagePrompt || ''} label="图" />
                      <CopyButton text={d.videoPrompt || ''} label="视" />
                      <CopyButton
                        text={`画面：${d.description || ''}\n台词：${d.dialogue || '无'}\n运镜：${d.cameraMovement || ''}\n时长：${d.duration || ''}\n图片提示词：${d.imagePrompt || ''}\n视频提示词：${d.videoPrompt || ''}`}
                        label="全"
                      />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {previewShot && previewData && (
        <VideoPreviewModal
          open={true}
          shotId={previewShot.id}
          shotLabel={previewData.label || ''}
          videoStatus={(previewData.videoStatus as VideoStatus) || 'idle'}
          videoUrl={previewData.videoUrl}
          videoProvider={previewData.videoProvider}
          videoPrompt={previewData.videoPrompt}
          onClose={() => setPreviewShot(null)}
        />
      )}
    </>
  )
}
