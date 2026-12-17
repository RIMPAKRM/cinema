import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { resetClock, setClock } from '@/lib/clock'
import type { Booking, BookingStatus } from '@/lib/types'
import { renderApp, sessionAt, todayAt } from './helpers'

const MINUTE = 60 * 1000

function bookingWithStatus(id: string, status: BookingStatus, createdAt: number): Booking {
  return {
    id,
    sessionId: 's1',
    seats: [{ row: 5, number: 1 }],
    viewerName: 'Али',
    viewerPhone: '+7 701 123 45 67',
    totalPrice: 2500,
    status,
    createdAt,
    expiresAt: createdAt + 15 * MINUTE,
  }
}

describe('терминальные статусы неизменяемы в UI (R15, T040)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => resetClock())

  for (const status of ['expired', 'cancelled'] as const) {
    it(`страница брони «${status}»: ни «Оплатить», ни «Отменить»`, () => {
      setClock(() => todayAt(14, 0))
      const booking = bookingWithStatus('b1', status, todayAt(13, 0))
      localStorage.setItem('cinema:v1:bookings', JSON.stringify({ version: 1, bookings: [booking] }))
      renderApp('/booking/b1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
      expect(screen.queryByRole('button', { name: 'Оплатить' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Отменить' })).not.toBeInTheDocument()
    })

    it(`«Мои брони» со статусом «${status}»: кнопки «Отменить» нет`, () => {
      setClock(() => todayAt(14, 0))
      const booking = bookingWithStatus('b1', status, todayAt(13, 0))
      localStorage.setItem('cinema:v1:bookings', JSON.stringify({ version: 1, bookings: [booking] }))
      renderApp('/bookings', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
      expect(screen.queryByRole('button', { name: 'Отменить' })).not.toBeInTheDocument()
    })
  }
})
