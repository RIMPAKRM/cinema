import { Link, useParams } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Countdown } from '@/components/countdown'
import { canCancelPaid } from '@/lib/deadlines'
import { formatPrice } from '@/lib/pricing'
import type { Booking, Session } from '@/lib/types'
import { effectiveStatus, useBookingStore } from '@/store/booking-store'
import { formatSeats, formatSessionTime, STATUS_LABELS } from './MyBookingsPage'

export function BookingPage() {
  const { id } = useParams()
  const { state, sessions, now } = useBookingStore()
  const booking = state.bookings.find((b) => b.id === id)
  if (!booking) {
    return (
      <div className="space-y-3">
        <h1 className="text-xl font-bold">Бронь не найдена</h1>
        <Link to="/" className="text-primary underline">
          К списку сеансов
        </Link>
      </div>
    )
  }
  const session = sessions.find((s) => s.id === booking.sessionId)
  return <BookingView booking={booking} session={session} nowTs={now} />
}

function BookingView({
  booking,
  session,
  nowTs,
}: {
  booking: Booking
  session: Session | undefined
  nowTs: number
}) {
  const { payBooking, cancelBooking } = useBookingStore()
  const status = effectiveStatus(booking, nowTs)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Бронь</h1>
        <Badge variant={status === 'paid' ? 'default' : 'secondary'}>{STATUS_LABELS[status]}</Badge>
      </div>
      <dl className="space-y-2">
        <div>
          <dt className="text-sm text-muted-foreground">Фильм</dt>
          <dd className="font-medium">{session?.movieTitle ?? '—'}</dd>
        </div>
        {session && (
          <div>
            <dt className="text-sm text-muted-foreground">Сеанс</dt>
            <dd className="font-medium">{formatSessionTime(session.startAt)}</dd>
          </div>
        )}
        <div>
          <dt className="text-sm text-muted-foreground">Места</dt>
          <dd className="font-medium">{formatSeats(booking)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Сумма</dt>
          <dd className="text-lg font-semibold">{formatPrice(booking.totalPrice)}</dd>
        </div>
      </dl>
      {status === 'pending' && (
        <>
          <Countdown expiresAt={booking.expiresAt} nowTs={nowTs} />
          <Button className="w-full" onClick={() => payBooking(booking.id)}>
            Оплатить
          </Button>
        </>
      )}
      {status === 'pending' && (
        <Button variant="outline" className="w-full" onClick={() => cancelBooking(booking.id)}>
          Отменить
        </Button>
      )}
      {status === 'paid' && session && canCancelPaid(nowTs, session.startAt) && (
        <Button variant="outline" className="w-full" onClick={() => cancelBooking(booking.id)}>
          Отменить
        </Button>
      )}
    </div>
  )
}
