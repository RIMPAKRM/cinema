import { afterEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { resetClock, setClock } from '@/lib/clock'
import { renderApp, sessionAt, todayAt } from './helpers'

describe('Экран сеансов (R1, R22)', () => {
  afterEach(() => resetClock())

  it('сеансы сгруппированы по дням: сегодня, завтра, послезавтра', () => {
    setClock(() => todayAt(10, 0))
    renderApp('/', [
      sessionAt('s1', 'Интерстеллар', 0, 19, 0),
      sessionAt('s2', 'Начало', 1, 15, 0),
      sessionAt('s3', 'Дюнкерк', 2, 20, 0),
    ])
    expect(screen.getByText('Сегодня')).toBeInTheDocument()
    expect(screen.getByText('Завтра')).toBeInTheDocument()
    expect(screen.getByText('Послезавтра')).toBeInTheDocument()
    expect(screen.getByText('Интерстеллар')).toBeInTheDocument()
    expect(screen.getByText('Начало')).toBeInTheDocument()
    expect(screen.getByText('Дюнкерк')).toBeInTheDocument()
  })

  it('карточка сеанса: фильм и время начала', () => {
    setClock(() => todayAt(10, 0))
    renderApp('/', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('Интерстеллар')).toBeInTheDocument()
    expect(screen.getByText(/19:00/)).toBeInTheDocument()
  })

  it('сеанс с прошедшим дедлайном помечен «Бронирование закрыто» и не скрыт', () => {
    setClock(() => todayAt(18, 50))
    renderApp('/', [
      sessionAt('s1', 'Интерстеллар', 0, 19, 0), // до начала 10 минут — закрыто
      sessionAt('s2', 'Начало', 1, 15, 0), // завтра — открыто
    ])
    expect(screen.getByText('Бронирование закрыто')).toBeInTheDocument()
    expect(screen.getByText('Интерстеллар')).toBeInTheDocument()
    expect(screen.getByText('Начало')).toBeInTheDocument()
  })

  it('ровно за 15 минут до начала пометки ещё нет (Д2)', () => {
    setClock(() => todayAt(18, 45))
    renderApp('/', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.queryByText('Бронирование закрыто')).not.toBeInTheDocument()
  })

  it('пустое состояние: «Сеансов нет» (R22)', () => {
    setClock(() => todayAt(10, 0))
    renderApp('/', [])
    expect(screen.getByText('Сеансов нет')).toBeInTheDocument()
  })
})
