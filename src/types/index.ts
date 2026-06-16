import type { Node, Edge } from '@xyflow/react'

export type NodeType = 'story' | 'character' | 'scene' | 'shot' | 'prompt'

export interface StoryNodeData {
  label: string
  description: string
  genre: string
  tone: string
  [key: string]: unknown
}

export interface CharacterNodeData {
  label: string
  age: string
  personality: string
  appearance: string
  clothing: string
  speakingStyle: string
  referenceImage: string
  prompt: string
  [key: string]: unknown
}

export interface SceneNodeData {
  label: string
  location: string
  timeOfDay: string
  weather: string
  mood: string
  description: string
  imagePrompt: string
  videoPrompt: string
  [key: string]: unknown
}

export type VideoStatus = 'idle' | 'generating' | 'completed' | 'failed'
export type VideoProvider = 'runway' | 'kling' | 'jimeng' | 'fal'

export interface ShotNodeData {
  label: string
  shotNumber: number
  description: string
  dialogue: string
  cameraMovement: string
  duration: string
  characterId: string
  sceneId: string
  imagePrompt: string
  videoPrompt: string
  videoStatus: VideoStatus
  videoUrl?: string
  videoProvider?: VideoProvider
  videoTaskId?: string
  videoError?: string
  [key: string]: unknown
}

export interface PromptNodeData {
  label: string
  platform: string
  content: string
  [key: string]: unknown
}

export type AppNode = Node<StoryNodeData | CharacterNodeData | SceneNodeData | ShotNodeData | PromptNodeData>
export type AppEdge = Edge

export interface Character {
  id: string
  name: string
  age: string
  personality: string
  appearance: string
  clothing: string
  speakingStyle: string
  referenceImage: string
  prompt: string
}

export interface Scene {
  id: string
  name: string
  location: string
  timeOfDay: string
  weather: string
  mood: string
  description: string
  imagePrompt: string
  videoPrompt: string
}

export interface Project {
  id: string
  name: string
  description: string
  createdAt: string
  updatedAt: string
  nodes: AppNode[]
  edges: AppEdge[]
  characters: Character[]
  scenes: Scene[]
}

export type Platform = '即梦' | '可灵' | 'Runway' | 'Midjourney' | '豆包' | '通义万相' | 'Stable Diffusion'

export const PLATFORMS: Platform[] = ['即梦', '可灵', 'Runway', 'Midjourney', '豆包', '通义万相', 'Stable Diffusion']
