// ── 💾 Things this phone remembers ──────────────────────────
// localStorage, but it never crashes: in private browsing (or with storage full)
// saving does nothing and loading gives you the fallback.
//   load(key) / save(key, text)            save(key, null) forgets it
//   loadJson(key, fallback) / saveJson(key, value)

export function load(key, fallback = null) {
  try { return localStorage.getItem(key) ?? fallback } catch { return fallback }
}
export function save(key, text) {
  try {
    if (text == null) localStorage.removeItem(key)
    else localStorage.setItem(key, text)
  } catch { /* private mode */ }
}

export function loadJson(key, fallback = null) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback }
}
export const saveJson = (key, value) => save(key, value == null ? null : JSON.stringify(value))
