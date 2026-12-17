import { describe, expect, it } from 'vitest'
import { formatPrice, isStudentEligible, priceForRow, totalFor, totalWithDiscount } from './pricing'

describe('pricing (R4)', () => {
  it('граничные ряды: 3 — 1500, 4 — 2500, 7 — 2500, 8 — 3000', () => {
    expect(priceForRow(1)).toBe(1500)
    expect(priceForRow(3)).toBe(1500)
    expect(priceForRow(4)).toBe(2500)
    expect(priceForRow(7)).toBe(2500)
    expect(priceForRow(8)).toBe(3000)
  })

  it('С6: смешанные ряды 1+5+8 = 1500+2500+3000 = 7000', () => {
    expect(
      totalFor([
        { row: 1, number: 1 },
        { row: 5, number: 5 },
        { row: 8, number: 9 },
      ]),
    ).toBe(7000)
  })

  it('С1: два места ряда 2 = 3000', () => {
    expect(
      totalFor([
        { row: 2, number: 3 },
        { row: 2, number: 4 },
      ]),
    ).toBe(3000)
  })

  it('несуществующий ряд — ошибка', () => {
    expect(() => priceForRow(0)).toThrow()
    expect(() => priceForRow(9)).toThrow()
  })

  it('формат цены с разделителем тысяч', () => {
    expect(formatPrice(3000)).toBe('3 000 ₸')
    expect(formatPrice(7000)).toBe('7 000 ₸')
  })
})

describe('студенческая скидка (R27, Д11, Д14)', () => {
  const at = (h: number, m: number) => new Date(2026, 0, 17, h, m, 0).getTime()

  it('граница: 16:59 — скидка есть, 17:00 ровно — нет, 19:00 — нет', () => {
    expect(isStudentEligible(at(16, 59))).toBe(true)
    expect(isStudentEligible(at(17, 0))).toBe(false)
    expect(isStudentEligible(at(19, 0))).toBe(false)
  })

  it('С8: 3 000 ₸ со скидкой — 2 100 ₸', () => {
    expect(totalWithDiscount(3000, true, at(15, 0))).toBe(2100)
  })

  it('диван 6 000 ₸ со скидкой — 4 200 ₸', () => {
    expect(totalWithDiscount(6000, true, at(15, 0))).toBe(4200)
  })

  it('без отметки или на позднем сеансе — сумма полная', () => {
    expect(totalWithDiscount(3000, false, at(15, 0))).toBe(3000)
    expect(totalWithDiscount(3000, true, at(19, 0))).toBe(3000)
  })
})
