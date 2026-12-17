export interface Seat {
  row: number // 1–8
  number: number // 1–10
}

export type BookingStatus = 'pending' | 'paid' | 'expired' | 'cancelled'

export interface Booking {
  id: string
  sessionId: string
  seats: Seat[]
  viewerName: string
  viewerPhone: string
  totalPrice: number
  status: BookingStatus
  createdAt: number
  expiresAt: number
  closedAt?: number
}

export interface Session {
  id: string
  movieTitle: string
  startAt: number
  occupiedSeats: Seat[]
}

export interface SessionSeed {
  id: string
  movieTitle: string
  dayOffset: number
  time: string // "HH:MM"
  occupiedSeats: Seat[]
}

export interface Viewer {
  name: string
  phone: string
}

export const HALL_ROWS = 8
export const SEATS_PER_ROW = 10
export const MAX_SEATS_PER_BOOKING = 4

export function seatKey(seat: Seat): string {
  return `${seat.row}-${seat.number}`
}

export const SOFA_ROW = 8

export function isSofaSeat(seat: Seat): boolean {
  return seat.row === SOFA_ROW
}

/** Пары диванов ряда 8: (1,2), (3,4), (5,6), (7,8), (9,10) — Д12 */
export function sofaPartnerOf(seat: Seat): Seat | null {
  if (!isSofaSeat(seat)) return null
  const partner = seat.number % 2 === 1 ? seat.number + 1 : seat.number - 1
  return { row: seat.row, number: partner }
}

/** Выбор места ряда 8 всегда разворачивается в оба места дивана (R25) */
export function expandSofaSelection(seat: Seat): Seat[] {
  const partner = sofaPartnerOf(seat)
  return partner ? [seat, partner] : [seat]
}
