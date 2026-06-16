import type { VideoProvider } from '../../types'

export interface VideoGenerationInput {
  shotId: string
  prompt: string
  provider: VideoProvider
}

export interface VideoGenerationResult {
  status: 'completed' | 'failed'
  videoUrl?: string
  taskId: string
  provider: VideoProvider
}

export interface VideoProviderAdapter {
  name: VideoProvider
  generate(input: VideoGenerationInput): Promise<VideoGenerationResult>
  testConnection?(): Promise<{ success: boolean; error?: string }>
}
