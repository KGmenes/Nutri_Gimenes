import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { generatePlanoWithGemini } from './api/gerar-plano.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'api-gerar-plano-dev',
        configureServer(server) {
          server.middlewares.use('/api/gerar-plano', async (req, res) => {
            if (req.method !== 'POST') {
              res.statusCode = 405
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Método não permitido. Use POST.' }))
              return
            }

            const apiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY
            if (!apiKey) {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'GEMINI_API_KEY não configurada no arquivo .env local.' }))
              return
            }

            try {
              const chunks: Buffer[] = []
              for await (const chunk of req) {
                chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
              }
              const rawBody = Buffer.concat(chunks).toString('utf-8')
              const body = rawBody ? JSON.parse(rawBody) : {}
              const dadosPaciente = body?.paciente || body || {}
              const plano = await generatePlanoWithGemini(dadosPaciente, apiKey)

              res.statusCode = 200
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(plano))
            } catch (err: any) {
              console.error('Erro no middleware local /api/gerar-plano:', err)
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: err?.message || 'Erro ao gerar plano alimentar com IA.' }))
            }
          })
        },
      },
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
