// ── 👀 Questions this phone has already seen ────────────────
// So a new game (or a new room) doesn't ask the same things again. Every phone at
// the table keeps its own list, and whoever starts the next game uses theirs.
const KEY = 'tech-deck-seen:'

export function seenList(kind) { // oldest first
  try { return JSON.parse(localStorage.getItem(KEY + kind)) ?? [] } catch { return [] }
}
export function markSeen(kind, texts, keep) {
  const list = [...seenList(kind).filter((t) => !texts.includes(t)), ...texts].slice(-keep)
  try { localStorage.setItem(KEY + kind, JSON.stringify(list)) } catch { /* private mode */ }
}
