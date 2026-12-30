// Little helpers for words on the screen.

// "1 card" / "5 cards" · plural(2, 'pass', 'passes')
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

// Dad / Dad & Sam / Dad, Sam & Jo
export const listOf = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`)
