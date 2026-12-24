// Is this screen the 📺 TV? (the-tech-deck.vercel.app/tv, or /?tv=ABCD)
export const isTvPage = () => /^\/tv\b/.test(location.pathname) || new URLSearchParams(location.search).has('tv')
