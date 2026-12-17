import type { Session, SessionSeed } from '@/lib/types'
import seed from './sessions.json'

/**
 * Даты сеансов вычисляются от дня запуска (research.md, решение 7):
 * dayOffset 0/1/2 → сегодня/завтра/послезавтра, иначе сеансы устарели бы.
 * Время — локальное время устройства (Д8).
 */
export function loadSessions(): Session[] {
  const data = seed as { sessions: SessionSeed[] }
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return data.sessions.map((s) => {
    const [hours = 0, minutes = 0] = s.time.split(':').map(Number)
    const date = new Date(today)
    date.setDate(date.getDate() + s.dayOffset)
    date.setHours(hours, minutes, 0, 0)
    return {
      id: s.id,
      movieTitle: s.movieTitle,
      startAt: date.getTime(),
      occupiedSeats: s.occupiedSeats,
    }
  })
}

/** День-дескриптор для группировки: 0 — сегодня, 1 — завтра, 2 — послезавтра */
export function dayOffsetOf(startAt: number, nowTs: number): number {
  const day = new Date(nowTs)
  day.setHours(0, 0, 0, 0)
  const start = new Date(startAt)
  start.setHours(0, 0, 0, 0)
  return Math.round((start.getTime() - day.getTime()) / (24 * 60 * 60 * 1000))
}
