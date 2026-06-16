import type { AppNode } from '../types'

export function generateCSVExport(nodes: AppNode[]): string {
  const shotNodes = nodes.filter(n => n.type === 'shot')
  let csv = '序号,镜头名称,画面描述,台词,运镜方式,时长,图片提示词,视频提示词,视频状态,视频平台,视频任务ID,视频链接\n'
  shotNodes.forEach((shot, i) => {
    const d = shot.data as Record<string, string>
    csv += `${i + 1},"${d.label || ''}","${(d.description || '').replace(/"/g, '""')}","${(d.dialogue || '').replace(/"/g, '""')}","${d.cameraMovement || ''}","${d.duration || ''}","${(d.imagePrompt || '').replace(/"/g, '""')}","${(d.videoPrompt || '').replace(/"/g, '""')}","${d.videoStatus || 'idle'}","${d.videoProvider || ''}","${d.videoTaskId || ''}","${d.videoUrl || ''}"\n`
  })
  return csv
}
