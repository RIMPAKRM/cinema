import type { Booking, BookingStatus } from '@/lib/types'
import { canCancelPaid, isExpired } from '@/lib/deadlines'

export type BookingEvent = 'pay' | 'cancel' | 'expire'

export interface TransitionContext {
  now: number
  sessionStartAt: number
}

export type TransitionResult =
  | { ok: true; status: BookingStatus }
  | { ok: false; error: string }

function refuse(error: string): TransitionResult {
  return { ok: false, error }
}

function accept(status: BookingStatus): TransitionResult {
  return { ok: true, status }
}

/**
 * Явная таблица переходов из спеки (data-model.md).
 * Любая комбинация «статус × событие», не заданная здесь, — отказ (R15).
 */
export function transition(
  booking: Booking,
  event: BookingEvent,
  ctx: TransitionContext,
): TransitionResult {
  if (booking.status === 'expired' || booking.status === 'cancelled') {
    return refuse(`Бронь в терминальном статусе «${booking.status}» неизменяема`)
  }

  if (booking.status === 'paid') {
    if (event === 'cancel') {
      if (!canCancelPaid(ctx.now, ctx.sessionStartAt)) {
        return refuse('Отмена оплаченной брони возможна не позже чем за 60 минут до начала')
      }
      return accept('cancelled')
    }
    return refuse('Оплаченную бронь нельзя изменить этим действием')
  }

  // pending
  if (event === 'expire') {
    if (!isExpired(ctx.now, booking.expiresAt)) {
      return refuse('Срок брони ещё не истёк')
    }
    return accept('expired')
  }
  if (isExpired(ctx.now, booking.expiresAt)) {
    return refuse('Бронь уже истекла')
  }
  if (event === 'pay') {
    return accept('paid')
  }
  if (event === 'cancel') {
    return accept('cancelled')
  }
  return refuse(`Неизвестное событие: ${event}`)
}
