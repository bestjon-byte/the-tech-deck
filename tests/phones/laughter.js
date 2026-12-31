// What the pretend phones' microphones hear, over and over: two seconds of quiet
// room, then three of everyone laughing (as loud hiss, 40 dB louder).
import { Buffer } from 'node:buffer'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const RATE = 48000
export function laughter() {
  const n = RATE * 5
  const wav = Buffer.alloc(44 + n * 2)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34)
  wav.write('data', 36); wav.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) {
    const db = i < RATE * 2 ? -58 : -18
    wav.writeInt16LE(Math.round((Math.random() * 2 - 1) * Math.sqrt(3) * 10 ** (db / 20) * 32767), 44 + i * 2)
  }
  const file = join(mkdtempSync(join(tmpdir(), 'laughter-')), 'laughter.wav')
  writeFileSync(file, wav)
  return file
}
