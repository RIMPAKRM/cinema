import { describe, expect, it } from 'vitest'
import { canCancelPaid, canCreateBooking, expiresAtFor, isExpired } from './deadlines'

const MINUTE = 60 * 1000
// Сеанс «сегодня в 19:00» как фиксированная метка
const startAt = new Date(2026, 0, 17, 19, 0, 0).getTime()
const at = (h: number, m: number) => new Date(2026, 0, 17, h, m, 0).getTime()

describe('дедлайн бронирования — С5 (R10, Д2)', () => {
  it('5a: за 16 минут (18:44) — можно', () => {
    expect(canCreateBooking(at(18, 44), startAt)).toBe(true)
  })

  it('5b: ровно за 15 минут (18:45) — можно', () => {
    expect(canCreateBooking(at(18, 45), startAt)).toBe(true)
  })

  it('5c: за 14 минут (18:46) — нельзя', () => {
    expect(canCreateBooking(at(18, 46), startAt)).toBe(false)
  })

  it('5b-граница: на 1 мс раньше 15 минут — можно, на 1 мс позже — нельзя', () => {
    const deadline = startAt - 15 * MINUTE
    expect(canCreateBooking(deadline, startAt)).toBe(true)
    expect(canCreateBooking(deadline + 1, startAt)).toBe(false)
  })
})

describe('дедлайн отмены оплаченной — С4 (R14, Д3)', () => {
  it('4a: за 61 минуту (17:59) — можно', () => {
    expect(canCancelPaid(at(17, 59), startAt)).toBe(true)
  })

  it('4b: ровно за 60 минут (18:00) — можно', () => {
    expect(canCancelPaid(at(18, 0), startAt)).toBe(true)
  })

  it('4c: за 59 минут (18:01) — нельзя', () => {
    expect(canCancelPaid(at(18, 1), startAt)).toBe(false)
  })
})

describe('автоснятие (R17)', () => {
  it('expiresAt = createdAt + 15 минут; истекла при now >= expiresAt', () => {
    const createdAt = at(14, 0)
    const expiresAt = expiresAtFor(createdAt)
    expect(expiresAt).toBe(createdAt + 15 * MINUTE)
    expect(isExpired(at(14, 14), expiresAt)).toBe(false)
    expect(isExpired(at(14, 15), expiresAt)).toBe(true)
    expect(isExpired(expiresAt - 1, expiresAt)).toBe(false)
    expect(isExpired(expiresAt, expiresAt)).toBe(true)
  })
})
