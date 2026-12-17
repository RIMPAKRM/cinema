import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { loadSessions } from '@/data/sessions'
import { BookingStoreProvider } from '@/store/booking-store'
import { router } from './router'
import './index.css'

const sessions = loadSessions()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BookingStoreProvider sessions={sessions}>
      <RouterProvider router={router} />
    </BookingStoreProvider>
  </StrictMode>,
)
