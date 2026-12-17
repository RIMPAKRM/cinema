import { describe, expect, it } from 'vitest'
import type { Booking } from '@/lib/types'
import { transition } from './transitions'

const MINUTE = 60 * 1000
const startAt = new Date(2026, 0, 17, 19, 0, 0).getTime()
const t0 = new Date(2026, 0, 17, 14, 0, 0).getTime()

function makeBooking(status: Booking['status'], overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'b1',
    sessionId: 's1',
    seats: [{ row: 5, number: 1 }],
    viewerName: 'Али',
    viewerPhone: '+7 701 123 45 67',
    totalPrice: 2500,
    status,
    createdAt: t0,
    expiresAt: t0 + 15 * MINUTE,
    ...overrides,
  }
}

const ctx = (now: number) => ({ now, sessionStartAt: startAt })

describe('разрешённые переходы (таблица спеки)', () => {
  it('pending → pay → paid, когда не истекла', () => {
    const result = transition(makeBooking('pending'), 'pay', ctx(t0 + 5 * MINUTE))
    expect(result).toEqual({ ok: true, status: 'paid' })
  })

  it('pending → cancel → cancelled, когда не истекла', () => {
    const result = transition(makeBooking('pending'), 'cancel', ctx(t0 + 14 * MINUTE))
    expect(result).toEqual({ ok: true, status: 'cancelled' })
  })

  it('pending → expire → expired, когда now >= expiresAt', () => {
    const result = transition(makeBooking('pending'), 'expire', ctx(t0 + 15 * MINUTE))
    expect(result).toEqual({ ok: true, status: 'expired' })
  })

  it('paid → cancel → cancelled за 61 минуту до начала', () => {
    const result = transition(makeBooking('paid'), 'cancel', ctx(startAt - 61 * MINUTE))
    expect(result).toEqual({ ok: true, status: 'cancelled' })
  })

  it('paid → cancel → cancelled ровно за 60 минут (4b)', () => {
    const result = transition(makeBooking('paid'), 'cancel', ctx(startAt - 60 * MINUTE))
    expect(result).toEqual({ ok: true, status: 'cancelled' })
  })
})

describe('запрещённые переходы — отказ, а не статус (R15)', () => {
  it('оплатить истёкшую по времени бронь нельзя', () => {
    const result = transition(makeBooking('pending'), 'pay', ctx(t0 + 15 * MINUTE))
    expect(result.ok).toBe(false)
  })

  it('отменить истёкшую по времени бронь нельзя', () => {
    const result = transition(makeBooking('pending'), 'cancel', ctx(t0 + 16 * MINUTE))
    expect(result.ok).toBe(false)
  })

  it('повторно оплатить оплаченную нельзя', () => {
    const result = transition(makeBooking('paid'), 'pay', ctx(t0 + 5 * MINUTE))
    expect(result.ok).toBe(false)
  })

  it('отменить оплаченную за 59 минут нельзя (4c)', () => {
    const result = transition(makeBooking('paid'), 'cancel', ctx(startAt - 59 * MINUTE))
    expect(result.ok).toBe(false)
  })

  it('expired — терминальный: любое событие отклоняется', () => {
    for (const event of ['pay', 'cancel', 'expire'] as const) {
      expect(transition(makeBooking('expired'), event, ctx(t0)).ok).toBe(false)
    }
  })

  it('cancelled — терминальный: любое событие отклоняется', () => {
    for (const event of ['pay', 'cancel', 'expire'] as const) {
      expect(transition(makeBooking('cancelled'), event, ctx(t0)).ok).toBe(false)
    }
  })

  it('expire до срока отклоняется', () => {
    const result = transition(makeBooking('pending'), 'expire', ctx(t0 + 14 * MINUTE))
    expect(result.ok).toBe(false)
  })
})
