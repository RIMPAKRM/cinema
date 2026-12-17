import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { resetClock, setClock } from '@/lib/clock'
import type { Booking } from '@/lib/types'
import { renderApp, sessionAt, todayAt } from './helpers'

const MINUTE = 60 * 1000

function pendingBooking(id: string, sessionId: string, createdAt: number): Booking {
  return {
    id,
    sessionId,
    seats: [{ row: 5, number: 1 }],
    viewerName: 'Али',
    viewerPhone: '+7 701 123 45 67',
    totalPrice: 2500,
    status: 'pending',
    createdAt,
    expiresAt: createdAt + 15 * MINUTE,
  }
}

describe('автоснятие на открытой странице (R15, R17, T035)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => resetClock())

  it('статус становится «Истекла» без перезагрузки, кнопки пропадают', async () => {
    // бронь создана в 13:50, истекает в 14:05; сейчас 14:04:50 — ещё жива
    const created = todayAt(13, 50)
    let currentNow = todayAt(14, 4) + 50 * 1000
    setClock(() => currentNow)
    const booking = pendingBooking('b1', 's1', created)
    localStorage.setItem('cinema:v1:bookings', JSON.stringify({ version: 1, bookings: [booking] }))

    renderApp('/booking/b1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('Ожидает оплаты')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Оплатить' })).toBeInTheDocument()

    // время приходит — тик провайдера переоценивает производные
    currentNow = todayAt(14, 5) + 1000
    await waitFor(
      () => expect(screen.getByText('Истекла')).toBeInTheDocument(),
      { timeout: 3000 },
    )
    expect(screen.queryByRole('button', { name: 'Оплатить' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Отменить' })).not.toBeInTheDocument()
  })

  it('место истёкшей брони свободно на схеме зала', async () => {
    const created = todayAt(13, 50)
    const expiredNow = todayAt(14, 6)
    setClock(() => expiredNow)
    const booking = pendingBooking('b1', 's1', created)
    localStorage.setItem('cinema:v1:bookings', JSON.stringify({ version: 1, bookings: [booking] }))

    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByRole('button', { name: 'Ряд 5, место 1' })).not.toBeDisabled()
  })
})
