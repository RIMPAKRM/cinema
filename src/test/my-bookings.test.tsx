import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import { resetClock, setClock } from '@/lib/clock'
import type { Booking } from '@/lib/types'
import { renderApp, sessionAt, todayAt } from './helpers'

function seedBooking(id: string, sessionId: string, createdAt: number): Booking {
  return {
    id,
    sessionId,
    seats: [{ row: 2, number: 3 }],
    viewerName: 'Али',
    viewerPhone: '+7 701 123 45 67',
    totalPrice: 1500,
    status: 'paid',
    createdAt,
    expiresAt: createdAt + 15 * 60 * 1000,
  }
}

function persistBookings(bookings: Booking[]) {
  localStorage.setItem('cinema:v1:bookings', JSON.stringify({ version: 1, bookings }))
}

describe('Мои брони (R19, R20, R23)', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => resetClock())

  it('сортировка: предстоящие по возрастанию начала, затем прошедшие по убыванию', () => {
    setClock(() => todayAt(12, 0))
    const sessions = [
      sessionAt('s-past-early', 'Вчерашний', -1, 20, 0),
      sessionAt('s-past-late', 'Сегодня утром', 0, 9, 0),
      sessionAt('s-up-early', 'Сегодня вечером', 0, 19, 0),
      sessionAt('s-up-late', 'Завтра', 1, 15, 0),
    ]
    persistBookings([
      seedBooking('b-past-late', 's-past-late', 0),
      seedBooking('b-up-late', 's-up-late', 0),
      seedBooking('b-past-early', 's-past-early', 0),
      seedBooking('b-up-early', 's-up-early', 0),
    ])

    renderApp('/bookings', sessions)
    const list = screen.getByRole('list')
    const titles = within(list)
      .getAllByText(/Вчерашний|Сегодня утром|Сегодня вечером|Завтра/)
      .map((el) => el.textContent)
    expect(titles).toEqual(['Сегодня вечером', 'Завтра', 'Сегодня утром', 'Вчерашний'])
  })

  it('карточка брони: фильм, время сеанса, места, сумма, статус', () => {
    setClock(() => todayAt(12, 0))
    persistBookings([seedBooking('b1', 's1', 0)])
    renderApp('/bookings', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('Интерстеллар')).toBeInTheDocument()
    expect(screen.getByText(/19:00/)).toBeInTheDocument()
    expect(screen.getByText('ряд 2, место 3')).toBeInTheDocument()
    expect(screen.getByText('1 500 ₸')).toBeInTheDocument()
    expect(screen.getByText('Оплачена')).toBeInTheDocument()
  })

  it('пустое состояние: «У вас пока нет броней» (R23)', () => {
    setClock(() => todayAt(12, 0))
    renderApp('/bookings', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('У вас пока нет броней')).toBeInTheDocument()
  })

  it('персистентность: брони и зритель переживают пересоздание приложения (R20, N3)', () => {
    setClock(() => todayAt(12, 0))
    persistBookings([seedBooking('b1', 's1', 0)])
    localStorage.setItem(
      'cinema:v1:viewer',
      JSON.stringify({ version: 1, viewer: { name: 'Али', phone: '+7 701 123 45 67' } }),
    )
    // «перезапуск»: отдельный рендер с нуля
    renderApp('/bookings', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('Интерстеллар')).toBeInTheDocument()
    // зритель доступен для автоподстановки
    renderApp('/session/s1', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getAllByLabelText('Имя').at(-1)).toHaveValue('Али')
  })

  it('битый JSON в localStorage не роняет приложение — пустое состояние', () => {
    setClock(() => todayAt(12, 0))
    localStorage.setItem('cinema:v1:bookings', '{не json')
    renderApp('/bookings', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('У вас пока нет броней')).toBeInTheDocument()
  })
})
