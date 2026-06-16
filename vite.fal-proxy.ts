import type { Plugin } from 'vite'
import { fal } from '@fal-ai/client'

interface FalProxyOptions {
  falKey: string
}

export function falProxyPlugin(options: FalProxyOptions): Plugin {
  // Configure fal client with the key
  // The key might need the fal-key: prefix if not already present
  const falKey = options.falKey
  if (falKey) {
    const credentials = falKey.startsWith('fal-key:') ? falKey : `fal-key:${falKey}`
    fal.config({ credentials })
  }

  return {
    name: 'fal-proxy',
    configureServer(server) {
      // Status endpoint - only checks if FAL_KEY is configured
      server.middlewares.use('/api/fal/status', async (_req, res) => {
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({
          configured: !!options.falKey,
          error: options.falKey ? undefined : 'FAL_KEY not configured in .env.local',
        }))
      })

      // Generate endpoint - actual video generation
      server.middlewares.use('/api/fal/generate', async (req, res) => {
        if (!options.falKey) {
          res.writeHead(500, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'FAL_KEY not configured in .env.local' }))
          return
        }

        if (req.method !== 'POST') {
          res.writeHead(405, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({ error: 'Method not allowed' }))
          return
        }

        let body = ''
        for await (const chunk of req) {
          body += chunk
        }

        try {
          const input = JSON.parse(body) as {
            model?: string
            prompt?: string
            [key: string]: unknown
          }

          const model = input.model || 'fal-ai/minimax/hailuo-02/standard/text-to-video'
          const prompt = (input.prompt || '').trim()

          // Empty prompt validation
          if (!prompt) {
            res.writeHead(400, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({
              error: '视频提示词为空，请先生成或填写视频提示词',
            }))
            return
          }

          // Use fal.subscribe for proper polling
          const result = await fal.subscribe(model as never, {
            input: {
              prompt,
              prompt_optimizer: true,
              duration: '6',
            },
          } as never)

          // Result structure: { data: { video: File }, requestId: string }
          const resultObj = result as Record<string, unknown>
          const dataObj = resultObj?.data as Record<string, unknown> | undefined
          const videoObj = dataObj?.video as Record<string, unknown> | undefined
          const videoUrl = (videoObj?.url as string) || (videoObj as unknown as string) || ''
          const requestId = (resultObj?.requestId as string) || ''

          if (!videoUrl) {
            res.writeHead(500, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify({
              error: 'fal.ai returned no video URL',
              raw: (result as Record<string, unknown>)?.data,
            }))
            return
          }

          res.writeHead(200, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({
            videoUrl: typeof videoUrl === 'string' ? videoUrl : String(videoUrl),
            requestId,
            raw: (result as Record<string, unknown>)?.data,
          }))
        } catch (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' })
          res.end(JSON.stringify({
            error: err instanceof Error ? err.message : String(err),
          }))
        }
      })
    },
  }
}
