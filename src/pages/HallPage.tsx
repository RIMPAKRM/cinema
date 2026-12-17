import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { HallSeatMap } from '@/components/hall-seat-map'
import { formatPrice, totalFor } from '@/lib/pricing'
import { MAX_SEATS_PER_BOOKING, seatKey, type Seat } from '@/lib/types'
import { occupiedSeatKeys, useBookingStore } from '@/store/booking-store'

export function HallPage() {
  const { id } = useParams()
  const { sessions, state, now } = useBookingStore()
  const session = sessions.find((s) => s.id === id)

  const [selected, setSelected] = useState<Seat[]>([])
  const [limitMessage, setLimitMessage] = useState(false)

  if (!session) {
    return (
      <div className="space-y-3">
        <h1 className="text-xl font-bold">Сеанс не найден</h1>
        <Link to="/" className="text-primary underline">
          К списку сеансов
        </Link>
      </div>
    )
  }

  const occupied = occupiedSeatKeys(session, state.bookings, now)
  const selectedKeys = new Set(selected.map(seatKey))

  function toggleSeat(seat: Seat) {
    const key = seatKey(seat)
    if (occupied.has(key)) return
    if (selectedKeys.has(key)) {
      setSelected((prev) => prev.filter((s) => seatKey(s) !== key))
      setLimitMessage(false)
      return
    }
    if (selected.length >= MAX_SEATS_PER_BOOKING) {
      setLimitMessage(true)
      return
    }
    setLimitMessage(false)
    setSelected((prev) => [...prev, seat])
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">{session.movieTitle}</h1>
        <p className="text-sm text-muted-foreground">
          {new Date(session.startAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
          {', '}
          {new Date(session.startAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
      <HallSeatMap occupiedKeys={occupied} selectedKeys={selectedKeys} onToggle={toggleSeat} />
      {limitMessage && (
        <p role="alert" className="text-sm text-destructive">
          В одной брони не больше 6 мест
        </p>
      )}
      <div className="text-lg font-semibold" aria-live="polite">
        Сумма: {formatPrice(totalFor(selected))}
      </div>
    </div>
  )
}
