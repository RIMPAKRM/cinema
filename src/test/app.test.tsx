import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App'

describe('скаффолд', () => {
  it('рендерит заголовок «Кинотеатр»', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Кинотеатр' })).toBeInTheDocument()
  })

  it('рендерит кнопку shadcn/ui', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Проверка shadcn/ui' })).toBeInTheDocument()
  })
})
