import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import type { Session } from '@/lib/types'
import { routes } from '@/router'
import { BookingStoreProvider } from '@/store/booking-store'

export function renderApp(route: string, sessions: Session[]) {
  const router = createMemoryRouter(routes, { initialEntries: [route] })
  const utils = render(
    <BookingStoreProvider sessions={sessions}>
      <RouterProvider router={router} />
    </BookingStoreProvider>,
  )
  return { router, ...utils }
}

/** Сеанс сегодня/завтра/послезавтра в заданное время (локальное) */
export function sessionAt(
  id: string,
  movieTitle: string,
  dayOffset: number,
  hours: number,
  minutes: number,
  occupiedSeats: Session['occupiedSeats'] = [],
): Session {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + dayOffset)
  d.setHours(hours, minutes, 0, 0)
  return { id, movieTitle, startAt: d.getTime(), occupiedSeats }
}

export function todayAt(hours: number, minutes: number): number {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setHours(hours, minutes, 0, 0)
  return d.getTime()
}
