import type { VideoProviderAdapter, VideoGenerationInput, VideoGenerationResult } from './types'

const FAL_PROXY_URL = '/api/fal/generate'
const FAL_STATUS_URL = '/api/fal/status'
const FAL_VIDEO_MODEL = 'fal-ai/minimax/hailuo-02/standard/text-to-video'

export class FalVideoProvider implements VideoProviderAdapter {
  name = 'fal' as const

  async generate(input: VideoGenerationInput): Promise<VideoGenerationResult> {
    const response = await fetch(FAL_PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: FAL_VIDEO_MODEL,
        prompt: input.prompt,
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      throw new Error(`fal.ai proxy error: ${response.status} - ${errText}`)
    }

    const data = await response.json() as {
      videoUrl?: string
      error?: string
      requestId?: string
    }

    if (data.error) {
      throw new Error(data.error)
    }

    if (!data.videoUrl) {
      throw new Error('fal.ai returned no video URL')
    }

    return {
      status: 'completed',
      videoUrl: data.videoUrl,
      taskId: data.requestId || `fal_${Date.now()}`,
      provider: 'fal',
    }
  }

  async testConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      // Only check if FAL_KEY is configured, don't generate video
      const response = await fetch(FAL_STATUS_URL)
      const data = await response.json() as { configured?: boolean; error?: string }

      if (data.configured) {
        return { success: true }
      }

      return { success: false, error: data.error || 'FAL_KEY not configured' }
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : String(err) }
    }
  }
}
