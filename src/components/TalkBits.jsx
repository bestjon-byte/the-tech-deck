// Small pieces shared by the 🗣️ talking games (Imposter, Dial It In, Scribble Whispers).

// A player's coloured initial. `hue(name)` comes from the board (hueOf by seat).
export function Avatar({ name, hue, size = 'md', online = true }) {
  return (
    <span className={`talk-avatar ${size}${online ? '' : ' away'}`} style={{ '--hue': hue(name) }}>
      {(name[0] ?? '?').toUpperCase()}
    </span>
  )
}

// "3/5 done · waiting for 🟣Sam 🟢Jo" — or `allDone` once nobody's left.
export function WaitingFor({ players, done, hue, online, verb, allDone }) {
  const waiting = players.filter((p) => !done[p])
  return (
    <div className="talk-waiting">
      {waiting.length === 0 ? allDone : (
        <>
          <span>{players.length - waiting.length}/{players.length} {verb} · waiting for</span>
          {waiting.map((p) => (
            <span key={p} className="talk-chip"><Avatar name={p} hue={hue} size="sm" online={online.has(p)} />{p}</span>
          ))}
        </>
      )}
    </div>
  )
}

// Everyone's total, best first, 👑 on the leader(s).
export function ScoreChips({ scores, me, hue }) {
  const order = Object.keys(scores ?? {}).sort((a, b) => scores[b] - scores[a])
  const best = scores?.[order[0]] ?? 0
  return (
    <div className="talk-scores">
      {order.map((p) => (
        <span key={p} className={`talk-score${p === me ? ' me' : ''}`} style={{ '--hue': hue(p) }}>
          <b>{best > 0 && scores[p] === best ? '👑 ' : ''}{p}</b> {scores[p]}
        </span>
      ))}
    </div>
  )
}
