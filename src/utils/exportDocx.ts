import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  HeadingLevel,
  BorderStyle,
  ShadingType,
} from 'docx'
import type { AppNode, Character, Scene, Platform } from '../types'

interface ExportDocxOptions {
  nodes: AppNode[]
  characters: Character[]
  scenes: Scene[]
  platform: Platform
}

function getDefaultCellBorders() {
  return {
    top: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
    left: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
    right: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
  }
}

function headerCell(text: string): TableCell {
  return new TableCell({
    children: [new Paragraph({
      children: [new TextRun({ text, bold: true, size: 20, font: 'Microsoft YaHei' })],
    })],
    shading: { type: ShadingType.SOLID, color: '2B579A', fill: '2B579A' },
    borders: getDefaultCellBorders(),
  })
}

function dataCell(text: string): TableCell {
  return new TableCell({
    children: [new Paragraph({
      children: [new TextRun({ text, size: 18, font: 'Microsoft YaHei' })],
    })],
    borders: getDefaultCellBorders(),
  })
}

export async function exportStoryboardDocx({
  nodes,
  characters,
  scenes,
  platform,
}: ExportDocxOptions) {
  const storyNode = nodes.find(n => n.type === 'story')
  const shotNodes = nodes.filter(n => n.type === 'shot')

  const children: (Paragraph | Table)[] = []

  // Title
  children.push(new Paragraph({
    children: [new TextRun({ text: '短视频分镜脚本', bold: true, size: 36, font: 'Microsoft YaHei' })],
    heading: HeadingLevel.HEADING_1,
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
  }))

  // Metadata
  children.push(new Paragraph({
    children: [
      new TextRun({ text: `导出时间：${new Date().toLocaleString('zh-CN')}`, size: 20, font: 'Microsoft YaHei', color: '666666' }),
    ],
    spacing: { after: 100 },
  }))

  children.push(new Paragraph({
    children: [
      new TextRun({ text: `目标平台：${platform}`, size: 20, font: 'Microsoft YaHei', color: '666666' }),
    ],
    spacing: { after: 300 },
  }))

  // Story summary
  if (storyNode) {
    children.push(new Paragraph({
      children: [new TextRun({ text: '故事概要', bold: true, size: 28, font: 'Microsoft YaHei' })],
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 150 },
    }))

    const sd = storyNode.data as Record<string, string>
    children.push(new Paragraph({
      children: [new TextRun({ text: sd.label || '', bold: true, size: 24, font: 'Microsoft YaHei' })],
      spacing: { after: 100 },
    }))

    if (sd.description) {
      children.push(new Paragraph({
        children: [new TextRun({ text: sd.description, size: 20, font: 'Microsoft YaHei' })],
        spacing: { after: 100 },
      }))
    }

    if (sd.genre || sd.tone) {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: `类型：${sd.genre || '-'} 基调：${sd.tone || '-'}`, size: 20, font: 'Microsoft YaHei', color: '666666' }),
        ],
        spacing: { after: 200 },
      }))
    }
  }

  // Characters
  if (characters.length > 0) {
    children.push(new Paragraph({
      children: [new TextRun({ text: '角色设定', bold: true, size: 28, font: 'Microsoft YaHei' })],
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 150 },
    }))

    characters.forEach(c => {
      children.push(new Paragraph({
        children: [new TextRun({ text: `${c.name}（${c.age}岁）`, bold: true, size: 22, font: 'Microsoft YaHei' })],
        spacing: { after: 80 },
      }))

      const fields = [
        { label: '性格', value: c.personality },
        { label: '外貌', value: c.appearance },
        { label: '服装', value: c.clothing },
        { label: '说话风格', value: c.speakingStyle },
        { label: '提示词', value: c.prompt },
      ]

      fields.forEach(f => {
        if (f.value) {
          children.push(new Paragraph({
            children: [
              new TextRun({ text: `${f.label}：`, bold: true, size: 20, font: 'Microsoft YaHei' }),
              new TextRun({ text: f.value, size: 20, font: 'Microsoft YaHei' }),
            ],
            spacing: { after: 40 },
          }))
        }
      })

      children.push(new Paragraph({ spacing: { after: 120 } }))
    })
  }

  // Scenes
  if (scenes.length > 0) {
    children.push(new Paragraph({
      children: [new TextRun({ text: '场景设定', bold: true, size: 28, font: 'Microsoft YaHei' })],
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 150 },
    }))

    scenes.forEach(s => {
      children.push(new Paragraph({
        children: [new TextRun({ text: s.name, bold: true, size: 22, font: 'Microsoft YaHei' })],
        spacing: { after: 80 },
      }))

      if (s.description) {
        children.push(new Paragraph({
          children: [new TextRun({ text: s.description, size: 20, font: 'Microsoft YaHei' })],
          spacing: { after: 40 },
        }))
      }

      if (s.imagePrompt) {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: '图片提示词：', bold: true, size: 20, font: 'Microsoft YaHei' }),
            new TextRun({ text: s.imagePrompt, size: 20, font: 'Microsoft YaHei', color: '4A90D9' }),
          ],
          spacing: { after: 40 },
        }))
      }

      if (s.videoPrompt) {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: '视频提示词：', bold: true, size: 20, font: 'Microsoft YaHei' }),
            new TextRun({ text: s.videoPrompt, size: 20, font: 'Microsoft YaHei', color: '4A90D9' }),
          ],
          spacing: { after: 40 },
        }))
      }

      children.push(new Paragraph({ spacing: { after: 120 } }))
    })
  }

  // Storyboard table
  children.push(new Paragraph({
    children: [new TextRun({ text: '分镜脚本', bold: true, size: 28, font: 'Microsoft YaHei' })],
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 200, after: 150 },
  }))

  if (shotNodes.length > 0) {
    const headerRow = new TableRow({
      children: [
        headerCell('镜号'),
        headerCell('镜头名称'),
        headerCell('画面描述'),
        headerCell('台词'),
        headerCell('运镜方式'),
        headerCell('时长'),
        headerCell('图片提示词'),
        headerCell('视频提示词'),
        headerCell('视频状态'),
        headerCell('视频平台'),
      ],
      tableHeader: true,
    })

    const videoStatusLabels: Record<string, string> = {
      idle: '未生成',
      generating: '生成中',
      completed: '已完成',
      failed: '失败',
    }

    const dataRows = shotNodes.map((shot, i) => {
      const d = shot.data as Record<string, string>
      return new TableRow({
        children: [
          dataCell(`${i + 1}`),
          dataCell(d.label || ''),
          dataCell(d.description || ''),
          dataCell(d.dialogue || ''),
          dataCell(d.cameraMovement || ''),
          dataCell(d.duration || ''),
          dataCell(d.imagePrompt || ''),
          dataCell(d.videoPrompt || ''),
          dataCell(videoStatusLabels[d.videoStatus || 'idle'] || '未生成'),
          dataCell(d.videoProvider || ''),
        ],
      })
    })

    const table = new Table({
      rows: [headerRow, ...dataRows],
      width: {
        size: 100,
        type: WidthType.PERCENTAGE,
      },
    })

    children.push(table)
  } else {
    children.push(new Paragraph({
      children: [new TextRun({ text: '暂无分镜内容', size: 20, font: 'Microsoft YaHei', color: '999999', italics: true })],
      spacing: { after: 200 },
    }))
  }

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      children,
    }],
  })

  const blob = await Packer.toBlob(doc)
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const date = new Date().toISOString().slice(0, 10)
  a.download = `短视频分镜脚本_${date}.docx`
  a.click()
  URL.revokeObjectURL(url)
}
