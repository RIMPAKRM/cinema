export const BOOKING_DEADLINE_MINUTES = 15
export const CANCEL_PAID_DEADLINE_MINUTES = 60
export const BOOKING_TTL_MINUTES = 15

const MINUTE = 60 * 1000

/** Создание брони разрешено при now ≤ startAt − 15 мин (включительно, Д2) */
export function canCreateBooking(nowTs: number, startAt: number): boolean {
  return nowTs <= startAt - BOOKING_DEADLINE_MINUTES * MINUTE
}

/** Отмена оплаченной разрешена при now ≤ startAt − 60 мин (включительно, Д3) */
export function canCancelPaid(nowTs: number, startAt: number): boolean {
  return nowTs <= startAt - CANCEL_PAID_DEADLINE_MINUTES * MINUTE
}

/** Бронь истекла при now ≥ expiresAt */
export function isExpired(nowTs: number, expiresAt: number): boolean {
  return nowTs >= expiresAt
}

export function expiresAtFor(createdAt: number): number {
  return createdAt + BOOKING_TTL_MINUTES * MINUTE
}
