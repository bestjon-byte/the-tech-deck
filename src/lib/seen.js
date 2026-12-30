// ── 👀 Questions this phone has already seen ────────────────
// So a new game (or a new room) doesn't ask the same things again. Every phone at
// the table keeps its own list, and whoever starts the next game uses theirs.
import { loadJson, saveJson } from './store'

const KEY = 'tech-deck-seen:'

export const seenList = (kind) => loadJson(KEY + kind, []) // oldest first
export function markSeen(kind, texts, keep) {
  const list = [...seenList(kind).filter((t) => !texts.includes(t)), ...texts].slice(-keep)
  saveJson(KEY + kind, list)
}
