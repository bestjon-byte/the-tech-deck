import { Component } from 'react'
import { saveJson } from '../lib/store'

const LAST_CRASH = 'tech-deck-crash'

// Catches any crash and shows a friendly reload screen instead of a blank page.
// Cards are safe because they live in Liveblocks storage. It also shows what went
// wrong, small, so a screenshot is enough to track it down (and the last one is
// kept on the phone: localStorage `tech-deck-crash`).
export default class ErrorBoundary extends Component {
  state = { crash: null }

  static getDerivedStateFromError(error) {
    return { crash: { message: String(error?.message ?? error), where: '' } }
  }

  componentDidCatch(error, info) {
    const crash = {
      message: String(error?.message ?? error),
      where: (info.componentStack ?? '').split('\n').map((l) => l.trim().replace(/^at (\S+).*/, '$1')).filter(Boolean).slice(0, 4).join(' < '),
      stack: String(error?.stack ?? '').slice(0, 1500),
      version: import.meta.env.VITE_APP_VERSION,
      at: new Date().toISOString(),
    }
    saveJson(LAST_CRASH, crash)
    this.setState({ crash })
  }

  render() {
    const { crash } = this.state
    if (!crash) return this.props.children
    return (
      <div className="lobby">
        <div className="landing-logo">😬</div>
        <h2>Something crashed</h2>
        <p className="lobby-sub">Your cards are still saved. Reload, then tap Rejoin.</p>
        <button className="big-btn create-btn" onClick={() => window.location.reload()}>Reload</button>
        <p className="crash-details">
          📸 Screenshot this for whoever fixes it:<br />
          {crash.message}<br />
          {crash.where}<br />
          v{crash.version} · {crash.at}
        </p>
      </div>
    )
  }
}
