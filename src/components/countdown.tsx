interface CountdownProps {
  expiresAt: number
  nowTs: number
}

/**
 * Остаток до автоснятия mm:ss (R16). Значение — только от timestamps:
 * перезагрузка не сбивает отсчёт (N3).
 */
export function Countdown({ expiresAt, nowTs }: CountdownProps) {
  const remainingMs = Math.max(0, expiresAt - nowTs)
  const totalSeconds = Math.ceil(remainingMs / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return (
    <div role="timer" aria-label="До снятия брони" className="rounded-md border bg-accent p-3 text-center">
      <div className="text-sm text-muted-foreground">До снятия брони</div>
      <div className="font-mono text-2xl font-bold tabular-nums">
        {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </div>
    </div>
  )
}
