import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BookingForm } from '@/components/booking-form'
import { HallSeatMap } from '@/components/hall-seat-map'
import { canCreateBooking } from '@/lib/deadlines'
import { formatPrice, isStudentEligible, totalFor, totalWithDiscount } from '@/lib/pricing'
import { expandSofaSelection, HALL_ROWS, MAX_SEATS_PER_BOOKING, SEATS_PER_ROW, seatKey, type Seat, type Session } from '@/lib/types'
import { occupiedSeatKeys, useBookingStore } from '@/store/booking-store'

export function HallPage() {
  const { id } = useParams()
  const { sessions } = useBookingStore()
  const session = sessions.find((s) => s.id === id)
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
  return <HallView session={session} />
}

function HallView({ session }: { session: Session }) {
  const navigate = useNavigate()
  const { state, now, createBooking } = useBookingStore()

  const [selected, setSelected] = useState<Seat[]>([])
  const [limitMessage, setLimitMessage] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [unavailableSeats, setUnavailableSeats] = useState<Seat[]>([])
  const [isStudent, setIsStudent] = useState(false)
  const submittingRef = useRef(false)

  const occupied = occupiedSeatKeys(session, state.bookings, now)
  const selectedKeys = new Set(selected.map(seatKey))

  function toggleSeat(seat: Seat) {
    // R25: выбор места ряда 8 всегда разворачивается в оба места дивана
    const seats = expandSofaSelection(seat)
    if (seats.some((s) => occupied.has(seatKey(s)))) return
    if (seats.every((s) => selectedKeys.has(seatKey(s)))) {
      const keys = new Set(seats.map(seatKey))
      setSelected((prev) => prev.filter((s) => !keys.has(seatKey(s))))
      setLimitMessage(false)
      return
    }
    if (selected.length + seats.length > MAX_SEATS_PER_BOOKING) {
      setLimitMessage(true)
      return
    }
    setLimitMessage(false)
    setSelected((prev) => [...prev, ...seats.filter((s) => !selectedKeys.has(seatKey(s)))])
  }

  function handleSubmit({ name, phone }: { name: string; phone: string }) {
    // R24: повторная отправка до результата первой не создаёт вторую бронь
    if (submittingRef.current) return
    submittingRef.current = true
    const result = createBooking({ sessionId: session.id, seats: selected, name, phone, isStudent })
    if (result.ok) {
      navigate(`/booking/${result.booking.id}`)
      return
    }
    setSubmitError(result.error)
    // R9: показать, какие места недоступны
    setUnavailableSeats(result.unavailableSeats ?? [])
    submittingRef.current = false
  }

  const noSeatsSelected = selected.length === 0
  const bookingClosed = !canCreateBooking(now, session.startAt)
  const noFreeSeats = occupied.size >= HALL_ROWS * SEATS_PER_ROW
  const studentEligible = isStudentEligible(session.startAt)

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
      {noFreeSeats && (
        <p role="status" className="font-medium text-muted-foreground">
          Свободных мест нет
        </p>
      )}
      <HallSeatMap occupiedKeys={occupied} selectedKeys={selectedKeys} onToggle={toggleSeat} />
      {limitMessage && (
        <p role="alert" className="text-sm text-destructive">
          В одной брони не больше 4 мест
        </p>
      )}
      <div className="text-lg font-semibold" aria-live="polite">
        Сумма: {formatPrice(totalWithDiscount(totalFor(selected), isStudent, session.startAt))}
      </div>
      {submitError && (
        <div role="alert" className="text-sm text-destructive">
          <p>{submitError}</p>
          {unavailableSeats.length > 0 && (
            <p>
              Недоступны:{' '}
              {unavailableSeats.map((s) => `ряд ${s.row}, место ${s.number}`).join('; ')}
            </p>
          )}
        </div>
      )}
      {bookingClosed && (
        <p role="alert" className="text-sm text-destructive">
          Бронирование закрыто: до начала сеанса меньше 15 минут
        </p>
      )}
      <BookingForm
        defaultName={state.viewer?.name}
        defaultPhone={state.viewer?.phone}
        disabled={noSeatsSelected || bookingClosed || noFreeSeats}
        studentVisible={studentEligible}
        isStudent={isStudent}
        onStudentChange={setIsStudent}
        onValidSubmit={handleSubmit}
      />
    </div>
  )
}
