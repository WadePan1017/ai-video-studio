import type { StoryboardResult } from '../services/mimo'

interface ParseResult {
  result: StoryboardResult
  warnings: string[]
}

function defaults<T>(val: T | undefined, fallback: T): T {
  return val !== undefined && val !== null ? val : fallback
}

function validateStory(story: StoryboardResult['story']): StoryboardResult['story'] {
  return {
    title: defaults(story?.title, '未命名故事'),
    description: defaults(story?.description, ''),
    genre: defaults(story?.genre, '未知'),
    tone: defaults(story?.tone, '未知'),
  }
}

function validateCharacters(characters: StoryboardResult['characters']): StoryboardResult['characters'] {
  if (!Array.isArray(characters)) return []
  return characters.map(c => ({
    name: defaults(c?.name, '未知角色'),
    age: defaults(c?.age, ''),
    personality: defaults(c?.personality, ''),
    appearance: defaults(c?.appearance, ''),
    clothing: defaults(c?.clothing, ''),
    speakingStyle: defaults(c?.speakingStyle, ''),
    prompt: defaults(c?.prompt, ''),
  }))
}

function validateScenes(scenes: StoryboardResult['scenes']): StoryboardResult['scenes'] {
  if (!Array.isArray(scenes)) return []
  return scenes.map(s => ({
    name: defaults(s?.name, '未知场景'),
    location: defaults(s?.location, ''),
    timeOfDay: defaults(s?.timeOfDay, ''),
    weather: defaults(s?.weather, ''),
    mood: defaults(s?.mood, ''),
    description: defaults(s?.description, ''),
    imagePrompt: defaults(s?.imagePrompt, ''),
    videoPrompt: defaults(s?.videoPrompt, ''),
  }))
}

function validateShots(shots: StoryboardResult['shots']): StoryboardResult['shots'] {
  if (!Array.isArray(shots)) return []
  return shots.map((s, i) => ({
    label: defaults(s?.label, `第${i + 1}镜`),
    shotNumber: defaults(s?.shotNumber, i + 1),
    description: defaults(s?.description, ''),
    dialogue: defaults(s?.dialogue, ''),
    cameraMovement: defaults(s?.cameraMovement, ''),
    duration: defaults(s?.duration, '5s'),
    imagePrompt: defaults(s?.imagePrompt, ''),
    videoPrompt: defaults(s?.videoPrompt, ''),
  }))
}

export function parseAiJson(rawText: string, provider: string): ParseResult {
  const warnings: string[] = []

  // Remove markdown code blocks if present
  const cleaned = rawText.replace(/```json\s*/g, '').replace(/```\s*/g, '')
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error(`Failed to parse JSON from ${provider} response`)
  }

  let jsonStr = jsonMatch[0]
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/,\s*([\]}])/g, '$1')

  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(jsonStr)
  } catch {
    const firstBrace = jsonStr.indexOf('{')
    const lastBrace = jsonStr.lastIndexOf('}')
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      jsonStr = jsonStr.slice(firstBrace, lastBrace + 1)
      raw = JSON.parse(jsonStr)
    } else {
      throw new Error(`Failed to parse JSON from ${provider} response`)
    }
  }

  // Validate and apply defaults
  const story = validateStory(raw.story as StoryboardResult['story'])
  const characters = validateCharacters(raw.characters as StoryboardResult['characters'])
  const scenes = validateScenes(raw.scenes as StoryboardResult['scenes'])
  let shots = validateShots(raw.shots as StoryboardResult['shots'])

  // Clamp shots count
  if (shots.length < 6) {
    warnings.push(`生成内容偏少：仅 ${shots.length} 个分镜（建议 8-12 个）`)
  }
  if (shots.length > 12) {
    const originalCount = shots.length
    shots = shots.slice(0, 12)
    warnings.push(`分镜数量过多（${originalCount} 个），已自动截断到 12 个`)
  }

  // Check for missing fields
  if (!story.title || story.title === '未命名故事') {
    warnings.push('故事标题缺失，已使用默认值')
  }
  if (characters.length === 0) {
    warnings.push('未生成角色，已使用空列表')
  }
  if (scenes.length === 0) {
    warnings.push('未生成场景，已使用空列表')
  }

  return {
    result: { story, characters, scenes, shots },
    warnings,
  }
}
