import type { Platform } from '../types'
import { buildPromptForShot, buildIdentityPrompt } from './promptTemplates'
import { parseAiJson } from '../utils/parseAiJson'

const MIMO_BASE_URL = 'https://token-plan-cn.xiaomimimo.com/v1'
const MIMO_MODEL = 'mimo-v2.5'

interface Character {
  name: string
  age: string
  personality: string
  appearance: string
  clothing: string
  speakingStyle: string
  prompt: string
}

interface Scene {
  name: string
  location: string
  timeOfDay: string
  weather: string
  mood: string
  description: string
  imagePrompt: string
  videoPrompt: string
}

interface Shot {
  label: string
  shotNumber: number
  description: string
  dialogue: string
  cameraMovement: string
  duration: string
  imagePrompt: string
  videoPrompt: string
}

export interface StoryboardResult {
  story: { title: string; description: string; genre: string; tone: string }
  characters: Character[]
  scenes: Scene[]
  shots: Shot[]
}

function buildSystemPrompt(platform: Platform): string {
  const lang = ['Runway', 'Midjourney', 'Stable Diffusion'].includes(platform) ? 'English' : 'Chinese'
  return `你是一个专业的短视频分镜编剧。用户会给你一个故事创意，你需要生成完整的分镜脚本。

请严格按照以下 JSON 格式输出，不要输出任何其他内容：

{
  "story": {
    "title": "故事标题（8字以内）",
    "description": "一句话故事概要",
    "genre": "类型（如：悬疑/科幻/爱情）",
    "tone": "基调（如：紧张、温暖）"
  },
  "characters": [
    {
      "name": "角色名",
      "age": "年龄",
      "personality": "性格特点",
      "appearance": "外貌描述",
      "clothing": "服装描述",
      "speakingStyle": "说话风格",
      "prompt": "${lang === 'English' ? 'English character appearance prompt for AI image generation' : '角色外貌英文提示词，用于AI图像生成'}"
    }
  ],
  "scenes": [
    {
      "name": "场景名称",
      "location": "位置类型",
      "timeOfDay": "时间",
      "weather": "天气",
      "mood": "氛围",
      "description": "场景详细描述"
    }
  ],
  "shots": [
    {
      "label": "第N镜",
      "shotNumber": 1,
      "description": "画面描述",
      "dialogue": "台词（没有则为空字符串）",
      "cameraMovement": "运镜方式",
      "duration": "时长（如5s）"
    }
  ]
}

要求：
- 生成2-3个角色
- 生成3-5个场景
- 生成8-12个分镜
- 每个分镜有明确的画面描述、台词、运镜方式
- 角色描述要具体，包含外貌、服装、气质
- ${lang === 'English' ? 'All prompts in English' : '提示词用中文'}

只输出纯 JSON，不要输出其他任何内容。不要用 markdown 代码块包裹。`
}

export async function generateWithMiMo(
  apiKey: string,
  idea: string,
  platform: Platform,
  onChunk: (text: string) => void,
): Promise<StoryboardResult> {
  const response = await fetch(`${MIMO_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MIMO_MODEL,
      messages: [
        { role: 'system', content: buildSystemPrompt(platform) },
        { role: 'user', content: `故事创意：${idea}` },
      ],
      stream: true,
      temperature: 0.7,
      max_tokens: 4096,
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`MiMo API error: ${response.status} - ${err}`)
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('No response body')

  const decoder = new TextDecoder()
  let fullText = ''
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const data = line.slice(6).trim()
      if (data === '[DONE]') continue

      try {
        const parsed = JSON.parse(data)
        const delta = parsed.choices?.[0]?.delta?.content
        if (delta) {
          fullText += delta
          onChunk(fullText)
        }
      } catch {
        // skip malformed chunks
      }
    }
  }

  // Parse the JSON from the response
  const { result } = parseAiJson(fullText, 'MiMo')

  // Generate prompts based on platform
  result.shots.forEach((shot, i) => {
    const ctx = {
      shot,
      characters: result.characters,
      scenes: result.scenes,
      relevantCharacter: result.characters[i % result.characters.length],
      relevantScene: result.scenes[i % result.scenes.length],
    }
    const prompts = buildPromptForShot(platform, ctx)
    shot.imagePrompt = prompts.imagePrompt
    shot.videoPrompt = prompts.videoPrompt
  })

  // Generate scene prompts
  result.scenes.forEach(scene => {
    const ctx = {
      shot: { label: '', shotNumber: 0, description: scene.description, dialogue: '', cameraMovement: '全景', duration: '0s' },
      characters: result.characters,
      scenes: result.scenes,
      relevantScene: scene,
    }
    const prompts = buildPromptForShot(platform, ctx)
    scene.imagePrompt = prompts.imagePrompt
    scene.videoPrompt = prompts.videoPrompt
  })

  // Add identity prompts
  result.characters.forEach(char => {
    char.prompt = buildIdentityPrompt(char)
  })

  return result
}

export async function testMiMoConnection(apiKey: string): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(`${MIMO_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MIMO_MODEL,
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 5,
      }),
    })

    if (!response.ok) {
      const err = await response.text()
      return { success: false, error: `${response.status}: ${err.slice(0, 100)}` }
    }

    return { success: true }
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) }
  }
}
