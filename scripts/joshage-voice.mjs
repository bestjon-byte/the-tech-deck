// ── 🎙️ Make Joshage's voice clips ───────────────────────────
//
// Run after adding or changing questions in src/games/words/joshageQuestions.js:
//
//   node scripts/joshage-voice.mjs
//
// It works out every line Joshage says (src/games/rules/joshageVoice.js),
// records any that are missing into public/sounds/joshage/ and deletes clips
// nothing uses any more. The recording is done by scripts/joshage-voice.py with
// the free Kokoro text-to-speech model (voice "bm_fable", British male).
// First time only, it needs:
//   python3 -m venv ~/.joshage-voice && ~/.joshage-voice/bin/pip install kokoro-onnx soundfile
//   (+ ffmpeg). The model (~330MB) downloads itself on the first run.
// Set JOSHAGE_PYTHON to use a different Python.

import { readdirSync, unlinkSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { homedir, tmpdir } from 'node:os'
import { allLines, clipName } from '../src/games/rules/joshageVoice.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dir = join(root, 'public/sounds/joshage')
mkdirSync(dir, { recursive: true })

const lines = allLines()
const want = new Map(lines.map((t) => [`${clipName(t)}.mp3`, t]))
const have = new Set(readdirSync(dir).filter((f) => f.endsWith('.mp3')))

let removed = 0
for (const f of have) if (!want.has(f)) { unlinkSync(join(dir, f)); removed++ }
const todo = [...want].filter(([f]) => !have.has(f)).map(([file, text]) => ({ file: join(dir, file), text }))
console.log(`${lines.length} lines · ${todo.length} to record · ${removed} old clips deleted`)
if (!todo.length) process.exit(0)

const list = join(tmpdir(), 'joshage-voice-todo.json')
writeFileSync(list, JSON.stringify(todo))
const python = process.env.JOSHAGE_PYTHON ?? join(homedir(), '.joshage-voice/bin/python')
const r = spawnSync(python, [join(root, 'scripts/joshage-voice.py'), list], { stdio: 'inherit' })
process.exit(r.status ?? 1)
