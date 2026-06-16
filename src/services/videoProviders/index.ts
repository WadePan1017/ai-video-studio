import type { VideoProvider } from '../../types'
import type { VideoProviderAdapter, VideoGenerationInput, VideoGenerationResult } from './types'
import { MockVideoProvider } from './mock'
import { FalVideoProvider } from './fal'

export type { VideoGenerationInput, VideoGenerationResult }

const adapters: Record<VideoProvider, VideoProviderAdapter> = {
  runway: new MockVideoProvider('runway'),
  kling: new MockVideoProvider('kling'),
  jimeng: new MockVideoProvider('jimeng'),
  fal: new FalVideoProvider(),
}

export async function generateShotVideo(input: VideoGenerationInput): Promise<VideoGenerationResult> {
  const adapter = adapters[input.provider]
  if (!adapter) {
    throw new Error(`Unknown video provider: ${input.provider}`)
  }
  return adapter.generate(input)
}

export async function testVideoProviderConnection(provider: VideoProvider): Promise<{ success: boolean; error?: string }> {
  const adapter = adapters[provider]
  if (!adapter?.testConnection) {
    return { success: false, error: 'Provider does not support connection testing' }
  }
  return adapter.testConnection()
}
