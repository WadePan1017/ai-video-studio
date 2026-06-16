import type { AppNode } from '../types'

export function generateMarkdownExport(
  nodes: AppNode[],
  characters: Array<{ name: string; age: string; personality: string; appearance: string; clothing?: string; speakingStyle?: string; prompt?: string }>,
  scenes: Array<{ name: string; description: string; imagePrompt?: string; videoPrompt?: string }>,
  aiOutput: string,
  platform?: string
): string {
  const storyNode = nodes.find(n => n.type === 'story')
  const shotNodes = nodes.filter(n => n.type === 'shot')

  let md = `# 短视频分镜脚本\n\n`
  md += `导出时间: ${new Date().toLocaleString('zh-CN')}\n`
  if (platform) md += `目标平台: ${platform}\n`
  md += `\n`

  if (storyNode) {
    md += `## 故事概要\n\n`
    md += `**标题:** ${storyNode.data.label}\n\n`
    md += `${storyNode.data.description}\n\n`
  }

  if (characters.length > 0) {
    md += `## 角色设定\n\n`
    characters.forEach(c => {
      md += `### ${c.name}\n`
      md += `- 年龄: ${c.age}\n`
      md += `- 性格: ${c.personality}\n`
      md += `- 外貌: ${c.appearance}\n`
      if (c.clothing) md += `- 服装: ${c.clothing}\n`
      if (c.speakingStyle) md += `- 说话风格: ${c.speakingStyle}\n`
      if (c.prompt) md += `- 提示词: ${c.prompt}\n`
      md += `\n`
    })
  }

  if (scenes.length > 0) {
    md += `## 场景设定\n\n`
    scenes.forEach(s => {
      md += `### ${s.name}\n`
      md += `${s.description}\n\n`
      if (s.imagePrompt) md += `- 图片提示词: ${s.imagePrompt}\n`
      if (s.videoPrompt) md += `- 视频提示词: ${s.videoPrompt}\n`
      md += `\n`
    })
  }

  if (shotNodes.length > 0) {
    md += `## 分镜脚本\n\n`
    shotNodes.forEach((shot, i) => {
      const d = shot.data as Record<string, string>
      md += `### 第${i + 1}镜 - ${d.label || ''}\n\n`
      md += `- **画面描述:** ${d.description || ''}\n`
      md += `- **台词:** ${d.dialogue || '无'}\n`
      md += `- **运镜:** ${d.cameraMovement || ''}\n`
      md += `- **时长:** ${d.duration || ''}\n`
      if (d.imagePrompt) md += `- **图片提示词:** ${d.imagePrompt}\n`
      if (d.videoPrompt) md += `- **视频提示词:** ${d.videoPrompt}\n`
      md += `\n`
    })
  }

  if (aiOutput) {
    md += `## AI 生成内容\n\n${aiOutput}\n`
  }

  return md
}
