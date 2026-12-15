// Copies the hand-tracking files (Apache-2.0, from npm) next to the app, so nothing is fetched from another site.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs'
const from = 'node_modules/@mediapipe/hands/', to = 'public/hands/'
mkdirSync(to, { recursive: true })
for (const f of readdirSync(from)) if (/^hand/.test(f) && !f.includes('landmark_full')) copyFileSync(from + f, to + f)
