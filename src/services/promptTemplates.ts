import type { Platform } from '../types'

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
}

interface Shot {
  label: string
  shotNumber: number
  description: string
  dialogue: string
  cameraMovement: string
  duration: string
}

export interface PromptContext {
  shot: Shot
  characters: Character[]
  scenes: Scene[]
  relevantCharacter?: Character
  relevantScene?: Scene
}

// ============================================================
// 角色一致性：为每个角色生成固定的 identityPrompt
// ============================================================

export function buildIdentityPrompt(char: Character): string {
  return `${char.age}岁，${char.appearance}，穿着${char.clothing}，气质${char.personality}`
}

// ============================================================
// 即梦（中文提示词）
// ============================================================

function buildImagePromptJiMeng(ctx: PromptContext): string {
  const { shot, characters, scenes, relevantCharacter, relevantScene } = ctx
  const char = relevantCharacter || characters[0]
  const scene = relevantScene || scenes[0]
  const identity = buildIdentityPrompt(char)

  const parts = [
    `主体：${char.name}，${identity}`,
    `场景：${scene?.description || '未知场景'}`,
    `动作：${shot.description}`,
    `情绪：紧张、专注`,
    `镜头语言：${shot.cameraMovement}`,
    `光线：${scene?.timeOfDay === '夜晚' ? '夜晚环境光，冷色调' : scene?.timeOfDay === '早晨' ? '清晨柔和光线' : '自然室内光线'}`,
    `风格：电影质感，浅景深，4K高清`,
  ]

  return parts.join('，')
}

function buildVideoPromptJiMeng(ctx: PromptContext): string {
  const { shot, characters, scenes, relevantCharacter, relevantScene } = ctx
  const char = relevantCharacter || characters[0]
  const scene = relevantScene || scenes[0]
  const identity = buildIdentityPrompt(char)

  const parts = [
    `镜头：${shot.cameraMovement}`,
    `主体：${char.name}，${identity}，${shot.description}`,
    `场景：${scene?.description || ''}`,
    `运动：${shot.cameraMovement}，画面流畅稳定`,
    `时长：${shot.duration}`,
    `风格：电影级画面，浅景深，自然光影`,
  ]

  return parts.join('，')
}

// ============================================================
// 可灵（中文提示词）
// ============================================================

function buildImagePromptKeLing(ctx: PromptContext): string {
  const { shot, characters, scenes, relevantCharacter, relevantScene } = ctx
  const char = relevantCharacter || characters[0]
  const scene = relevantScene || scenes[0]
  const identity = buildIdentityPrompt(char)

  const parts = [
    `一个${identity}的${char.name}`,
    `位于${scene?.description || '未知场景'}`,
    `正在${shot.description}`,
    `运镜方式：${shot.cameraMovement}`,
    `时长：${shot.duration}`,
    `光线：${scene?.timeOfDay === '夜晚' ? '低光环境，霓虹灯光反射' : '自然光照'}`,
    `画面质感：高分辨率，细腻肤质，真实质感，8K渲染`,
  ]

  return parts.join('，')
}

function buildVideoPromptKeLing(ctx: PromptContext): string {
  const { shot, characters, scenes, relevantCharacter, relevantScene } = ctx
  const char = relevantCharacter || characters[0]
  const scene = relevantScene || scenes[0]
  const identity = buildIdentityPrompt(char)

  const parts = [
    `镜头：${shot.cameraMovement}`,
    `主体：${identity}的${char.name}，${shot.description}`,
    `场景：${scene?.description || ''}`,
    `运镜：${shot.cameraMovement}，画面平滑过渡`,
    `时长：${shot.duration}`,
    `光线：${scene?.timeOfDay === '夜晚' ? '暗调氛围光' : '自然光照明'}`,
    `画面质感：电影级色调，高动态范围，真实物理渲染`,
  ]

  return parts.join('，')
}

// ============================================================
// Runway（英文 cinematic prompt）
// ============================================================

function buildImagePromptRunway(ctx: PromptContext): string {
  const { shot, characters, scenes, relevantCharacter, relevantScene } = ctx
  const char = relevantCharacter || characters[0]
  const scene = relevantScene || scenes[0]

  const parts = [
    `Subject: ${char.name}, ${char.age} years old, ${char.appearance}, wearing ${char.clothing}`,
    `Scene: ${scene?.description || 'unknown scene'}`,
    `Action: ${shot.description}`,
    `Camera: ${shot.cameraMovement}`,
    `Lighting: ${scene?.timeOfDay === '夜晚' ? 'moody nighttime lighting with cool tones' : scene?.timeOfDay === '早晨' ? 'soft morning light' : 'natural ambient lighting'}`,
    `Mood: tense, cinematic`,
    `Style: film grain, shallow depth of field, anamorphic lens, 4K cinematic still`,
  ]

  return parts.join('. ') + '.'
}

function buildVideoPromptRunway(ctx: PromptContext): string {
  const { shot, characters, scenes, relevantCharacter, relevantScene } = ctx
  const char = relevantCharacter || characters[0]
  const scene = relevantScene || scenes[0]

  const parts = [
    `Cinematic ${shot.cameraMovement.toLowerCase()} shot`,
    `${char.name}, ${char.age} years old, ${char.appearance}, wearing ${char.clothing}`,
    `${shot.description}`,
    `Setting: ${scene?.description || 'unknown'}`,
    `Lighting: ${scene?.timeOfDay === '夜晚' ? 'dark, moody, neon-lit' : 'natural light'}`,
    `Duration: ${shot.duration}`,
    `Style: cinematic color grading, shallow depth of field, film grain, anamorphic bokeh`,
  ]

  return parts.join('. ') + '.'
}

// ============================================================
// 调度器
// ============================================================

const imagePromptBuilders: Record<Platform, (ctx: PromptContext) => string> = {
  '即梦': buildImagePromptJiMeng,
  '可灵': buildImagePromptKeLing,
  'Runway': buildImagePromptRunway,
  'Midjourney': buildImagePromptRunway,
  '豆包': buildImagePromptJiMeng,
  '通义万相': buildImagePromptKeLing,
  'Stable Diffusion': buildImagePromptRunway,
}

const videoPromptBuilders: Record<Platform, (ctx: PromptContext) => string> = {
  '即梦': buildVideoPromptJiMeng,
  '可灵': buildVideoPromptKeLing,
  'Runway': buildVideoPromptRunway,
  'Midjourney': buildVideoPromptRunway,
  '豆包': buildVideoPromptJiMeng,
  '通义万相': buildVideoPromptKeLing,
  'Stable Diffusion': buildVideoPromptRunway,
}

export function buildPromptForShot(
  platform: Platform,
  ctx: PromptContext
): { imagePrompt: string; videoPrompt: string } {
  return {
    imagePrompt: imagePromptBuilders[platform](ctx),
    videoPrompt: videoPromptBuilders[platform](ctx),
  }
}
