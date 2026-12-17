import type { Seat } from './types'

export function priceForRow(row: number): number {
  if (row >= 1 && row <= 3) return 1500
  if (row >= 4 && row <= 7) return 2500
  if (row === 8) return 3000
  throw new Error(`Несуществующий ряд: ${row}`)
}

export function totalFor(seats: Seat[]): number {
  return seats.reduce((sum, seat) => sum + priceForRow(seat.row), 0)
}

export function formatPrice(amount: number): string {
  return `${amount.toLocaleString('ru-RU').replace(/ /g, ' ')} ₸`
}
