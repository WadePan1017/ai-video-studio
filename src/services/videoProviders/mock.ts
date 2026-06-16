import type { VideoProvider } from '../../types'
import type { VideoProviderAdapter, VideoGenerationInput, VideoGenerationResult } from './types'

export class MockVideoProvider implements VideoProviderAdapter {
  name: VideoProvider

  constructor(name: VideoProvider) {
    this.name = name
  }

  async generate(input: VideoGenerationInput): Promise<VideoGenerationResult> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 3000))

    // Mock: 90% success rate
    const success = Math.random() > 0.1

    if (success) {
      return {
        status: 'completed',
        videoUrl: `https://mock-${this.name}.example.com/videos/${input.shotId}.mp4`,
        taskId: `task_${Date.now()}_${input.shotId.slice(0, 6)}`,
        provider: this.name,
      }
    }

    return {
      status: 'failed',
      taskId: `task_${Date.now()}_${input.shotId.slice(0, 6)}`,
      provider: this.name,
    }
  }

  async testConnection(): Promise<{ success: boolean; error?: string }> {
    // Mock connection test
    await new Promise(resolve => setTimeout(resolve, 500))
    return { success: true }
  }
}
