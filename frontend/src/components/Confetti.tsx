import { useEffect, useState, type CSSProperties } from "react"

const PIECES = 70
const COLORS = ["#5661ff", "#22c55e", "#facc15", "#f472b6", "#38bdf8"]
const MAX_DELAY_MS = 600
const MAX_DURATION_MS = 3400

const createPiece = (_: unknown, index: number): CSSProperties => ({
  left: `${Math.random() * 100}%`,
  backgroundColor: COLORS[index % COLORS.length],
  animationDelay: `${Math.random() * MAX_DELAY_MS}ms`,
  animationDuration: `${2000 + Math.random() * (MAX_DURATION_MS - 2000)}ms`,
  "--confetti-drift": `${Math.random() * 240 - 120}px`,
  "--confetti-spin": `${360 + Math.random() * 720}deg`
} as CSSProperties)

/** One burst over the whole page, then removed. Hidden for people who prefer reduced motion. */
const Confetti = () => {
  const [pieces] = useState(() => Array.from({ length: PIECES }, createPiece))
  const [done, setDone] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDone(true), MAX_DELAY_MS + MAX_DURATION_MS)
    return () => clearTimeout(timer)
  }, [])

  if (done) return null
  return (
    <div aria-hidden data-testid="confetti" className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden">
      {pieces.map((style, index) => (
        <span key={index} className="confetti-piece" style={style} />
      ))}
    </div>
  )
}

export default Confetti
