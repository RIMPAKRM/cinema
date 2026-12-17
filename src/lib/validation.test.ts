import { describe, expect, it } from 'vitest'
import { validateViewer } from './validation'

describe('валидация зрителя (R7, Д4)', () => {
  it('корректные имя и телефон проходят', () => {
    const result = validateViewer('Али', '+7 701 123 45 67')
    expect(result.ok).toBe(true)
    expect(result.errors).toEqual({})
  })

  it('имя из 1 символа отклоняется с указанием поля name', () => {
    const result = validateViewer('А', '+7 701 123 45 67')
    expect(result.ok).toBe(false)
    expect(result.errors.name).toBeTruthy()
    expect(result.errors.phone).toBeUndefined()
  })

  it('имя из одних пробелов отклоняется (trim)', () => {
    expect(validateViewer('   ', '+7 701 123 45 67').ok).toBe(false)
  })

  it('имя с пробелами по краям считается без них', () => {
    expect(validateViewer(' Али ', '+7 701 123 45 67').ok).toBe(true)
    expect(validateViewer(' А ', '+7 701 123 45 67').ok).toBe(false)
  })

  it('телефон с 9 цифрами отклоняется с указанием поля phone', () => {
    const result = validateViewer('Али', '123456789')
    expect(result.ok).toBe(false)
    expect(result.errors.phone).toBeTruthy()
    expect(result.errors.name).toBeUndefined()
  })

  it('«+», пробелы, скобки и дефисы не считаются цифрами', () => {
    expect(validateViewer('Али', '+7 (701) 123-45-67').ok).toBe(true)
    expect(validateViewer('Али', '+7 (70) 12-3').ok).toBe(false)
  })

  it('обе ошибки указывают свои поля', () => {
    const result = validateViewer('', '123')
    expect(result.ok).toBe(false)
    expect(result.errors.name).toBeTruthy()
    expect(result.errors.phone).toBeTruthy()
  })
})
