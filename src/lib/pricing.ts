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

export const STUDENT_DISCOUNT_RATE = 0.3
export const STUDENT_DISCOUNT_BEFORE_HOUR = 17

/** Скидка 30% для сеансов, начинающихся строго раньше 17:00 (R27, Д11, Д14) */
export function isStudentEligible(startAt: number): boolean {
  return new Date(startAt).getHours() < STUDENT_DISCOUNT_BEFORE_HOUR
}

/** Сумма с учётом студенческой скидки; все цены делятся нацело (Д14) */
export function totalWithDiscount(baseTotal: number, isStudent: boolean, sessionStartAt: number): number {
  if (isStudent && isStudentEligible(sessionStartAt)) {
    return Math.round(baseTotal * (1 - STUDENT_DISCOUNT_RATE))
  }
  return baseTotal
}

export function formatPrice(amount: number): string {
  return `${amount.toLocaleString('ru-RU').replace(/ /g, ' ')} ₸`
}
