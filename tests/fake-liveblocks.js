// A pretend Liveblocks for testing the rules on a laptop (no internet, no room).
export class LiveObject {
  constructor(d = {}) { this.d = { ...d } }
  get(k) { return this.d[k] }
  set(k, v) { this.d[k] = v }
  delete(k) { delete this.d[k] }
  keys() { return Object.keys(this.d) }
  toJSON() { return plain(this) }
}
export class LiveList {
  constructor(a = []) { this.a = [...a] }
  get length() { return this.a.length }
  get(i) { return this.a[i] }
  push(x) { this.a.push(x) }
  insert(x, i) { this.a.splice(i, 0, x) }
  delete(i) { this.a.splice(i, 1) }
  toArray() { return [...this.a] }
  map(f) { return this.a.map(f) }
  [Symbol.iterator]() { return this.a[Symbol.iterator]() }
}
export function plain(v) {
  if (v instanceof LiveObject) return plain(v.d)
  if (v instanceof LiveList) return v.a.map(plain)
  if (Array.isArray(v)) return v.map(plain)
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]))
  return v
}
const no = () => { throw new Error('no hooks in tests') }
export const client = {}, RoomProvider = no, useStorage = no, useMutation = no, useOthers = no, useSelf = no, useUpdateMyPresence = no, useStatus = no, useSyncStatus = no, useBroadcastEvent = no, useEventListener = no
