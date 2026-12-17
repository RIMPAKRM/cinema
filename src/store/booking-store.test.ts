import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetClock } from '@/lib/clock'
import type { Seat, Session } from '@/lib/types'
import {
  applyEventToState,
  createBookingInState,
  effectiveStatus,
  occupiedSeatKeys,
  type StoreState,
} from './booking-store'

const MINUTE = 60 * 1000
const startAt = new Date(2026, 0, 17, 19, 0, 0).getTime()
const t0 = new Date(2026, 0, 17, 14, 0, 0).getTime()

const session: Session = {
  id: 's1',
  movieTitle: 'Интерстеллар',
  startAt,
  occupiedSeats: [{ row: 8, number: 8 }],
}

const seats: Seat[] = [
  { row: 2, number: 3 },
  { row: 2, number: 4 },
]

const empty: StoreState = { bookings: [], viewer: null }
const input = { sessionId: 's1', seats, name: 'Али', phone: '+7 701 123 45 67' }

describe('интеграция store с подменёнными часами', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => resetClock())

  it('полный цикл create → pay: места заняты, статус paid', () => {
    const created = createBookingInState(empty, input, [session], t0)
    expect(created.result.ok).toBe(true)
    if (!created.result.ok) return
    expect(created.result.booking.status).toBe('pending')
    expect(created.result.booking.totalPrice).toBe(3000)
    // места заняты этой бронью
    const occupied = occupiedSeatKeys(session, created.state.bookings, t0)
    expect(occupied.has('2-3')).toBe(true)
    expect(occupied.has('2-4')).toBe(true)

    const paid = applyEventToState(created.state, created.result.booking.id, 'pay', [session], t0 + MINUTE)
    expect(paid.ok).toBe(true)
    const booking = paid.state.bookings[0]
    expect(booking?.status).toBe('paid')
    expect(occupiedSeatKeys(session, paid.state.bookings, t0 + MINUTE).has('2-3')).toBe(true)
  })

  it('create → expire: после закрытого приложения статус expired, места свободны (С3)', () => {
    const created = createBookingInState(empty, input, [session], t0)
    if (!created.result.ok) throw new Error('create failed')
    const booking = created.result.booking

    // Приложение «закрыто»: состояние ушло в persistence как есть (pending).
    // Открытие в t0+20 мин: ленивый пересчёт
    const reopenAt = t0 + 20 * MINUTE
    expect(effectiveStatus(booking, reopenAt)).toBe('expired')
    expect(occupiedSeatKeys(session, created.state.bookings, reopenAt).has('2-3')).toBe(false)
    // seed-занятое место остаётся занятым
    expect(occupiedSeatKeys(session, created.state.bookings, reopenAt).has('8-8')).toBe(true)

    // материализация expire тоже возможна
    const expired = applyEventToState(created.state, booking.id, 'expire', [session], reopenAt)
    expect(expired.ok).toBe(true)
  })

  it('create → cancel: места освобождаются', () => {
    const created = createBookingInState(empty, input, [session], t0)
    if (!created.result.ok) throw new Error('create failed')
    const cancelled = applyEventToState(created.state, created.result.booking.id, 'cancel', [session], t0 + 2 * MINUTE)
    expect(cancelled.ok).toBe(true)
    expect(occupiedSeatKeys(session, cancelled.state.bookings, t0 + 2 * MINUTE).size).toBe(1) // только seed 8-8
  })

  it('отказ при занятом месте: недоступные места перечислены (R9)', () => {
    const first = createBookingInState(empty, input, [session], t0)
    const second = createBookingInState(first.state, input, [session], t0 + MINUTE)
    expect(second.result.ok).toBe(false)
    if (second.result.ok) return
    expect(second.result.unavailableSeats).toEqual(seats)
  })

  it('отказ после дедлайна бронирования (R10)', () => {
    const result = createBookingInState(empty, input, [session], startAt - 14 * MINUTE)
    expect(result.result.ok).toBe(false)
  })

  it('вторая бронь того же зрителя на тот же сеанс разрешена (R11)', () => {
    const first = createBookingInState(empty, input, [session], t0)
    const second = createBookingInState(
      first.state,
      { ...input, seats: [{ row: 2, number: 5 }] },
      [session],
      t0 + MINUTE,
    )
    expect(second.result.ok).toBe(true)
    expect(second.state.bookings).toHaveLength(2)
  })

  it('зритель сохраняется и обновляется при каждой брони (Д10)', () => {
    const first = createBookingInState(empty, input, [session], t0)
    expect(first.state.viewer).toEqual({ name: 'Али', phone: '+7 701 123 45 67' })
    const second = createBookingInState(
      first.state,
      { ...input, seats: [{ row: 3, number: 1 }], phone: '+7 777 999 88 77' },
      [session],
      t0 + MINUTE,
    )
    expect(second.state.viewer?.phone).toBe('+7 777 999 88 77')
    // обе брони остаются в списке устройства
    expect(second.state.bookings).toHaveLength(2)
  })

  it('отказ при невалидной форме и при 7 местах', () => {
    expect(createBookingInState(empty, { ...input, name: 'А' }, [session], t0).result.ok).toBe(false)
    const seven = [1, 2, 3, 4, 5, 6, 7].map((n) => ({ row: 2, number: n }))
    expect(createBookingInState(empty, { ...input, seats: seven }, [session], t0).result.ok).toBe(false)
  })
})
