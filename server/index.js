import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import app from './app.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const dist = path.join(root, 'dist')

// Local/production single-server mode: serve the built frontend + API on one port.
// In Vite dev, run `npm run server` (this file, port 3001) alongside `npm run dev` (proxy /api).
app.use(express.static(dist))
app.get(/^\/(?!api\/).*/, (req, res, next) => {
  res.sendFile(path.join(dist, 'index.html'), (err) => { if (err) next() })
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`ICPW server berjalan di http://localhost:${PORT}`)
})
