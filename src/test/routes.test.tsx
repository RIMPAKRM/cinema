import { afterEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { resetClock, setClock } from '@/lib/clock'
import { renderApp, sessionAt, todayAt } from './helpers'

describe('краевые маршруты (contracts/ui.md)', () => {
  afterEach(() => resetClock())

  it('несуществующий сеанс: сообщение и ссылка на главную', () => {
    setClock(() => todayAt(12, 0))
    renderApp('/session/nonexistent', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('Сеанс не найден')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'К списку сеансов' })).toBeInTheDocument()
  })

  it('несуществующая бронь: сообщение и ссылка на главную', () => {
    setClock(() => todayAt(12, 0))
    renderApp('/booking/nonexistent', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(screen.getByText('Бронь не найдена')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'К списку сеансов' })).toBeInTheDocument()
  })

  it('неизвестный путь: редирект на главную', () => {
    setClock(() => todayAt(12, 0))
    const { router } = renderApp('/random/path', [sessionAt('s1', 'Интерстеллар', 0, 19, 0)])
    expect(router.state.location.pathname).toBe('/')
    expect(screen.getByRole('heading', { name: 'Сеансы' })).toBeInTheDocument()
  })
})
