import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { Layout } from './layout'
import { SessionsPage } from './pages/SessionsPage'
import { HallPage } from './pages/HallPage'
import { BookingPage } from './pages/BookingPage'
import { MyBookingsPage } from './pages/MyBookingsPage'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <SessionsPage /> },
      { path: 'session/:id', element: <HallPage /> },
      { path: 'booking/:id', element: <BookingPage /> },
      { path: 'bookings', element: <MyBookingsPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
