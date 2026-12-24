// Is this screen the 📺 TV? (the-tech-deck.vercel.app/tv, or /?tv=ABCD)
// Phones and tellies love a capital letter or a stray dot, so /TV, /Tv/ and /tv. count too.
export const isTvPage = () => /^\/tv(?![a-z0-9])/i.test(location.pathname) || new URLSearchParams(location.search).has('tv')
