import { Component } from 'react'

export default function OrbFallback({ label = 'Decorative gradient illustration' }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center" role="img" aria-label={label}>
      <div className="orb-float relative h-64 w-64 sm:h-80 sm:w-80">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-gold-200 via-gold-500 to-stone-950 opacity-90" />
        <div className="absolute inset-6 rounded-full border border-white/50" />
        <div className="absolute inset-14 rounded-full border border-gold-100/40" />
        <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rotate-12 rounded-2xl border border-white/30 bg-ink/80 shadow-glow" />
      </div>
    </div>
  )
}

export class SceneBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    this.props.onError?.(error)
  }

  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}
