import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { canCancelPaid } from '@/lib/deadlines'
import { formatPrice } from '@/lib/pricing'
import type { Booking, BookingStatus, Session } from '@/lib/types'
import { effectiveStatus, useBookingStore } from '@/store/booking-store'

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Ожидает оплаты',
  paid: 'Оплачена',
  expired: 'Истекла',
  cancelled: 'Отменена',
}

export function formatSessionTime(startAt: number): string {
  const d = new Date(startAt)
  const date = d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
  const time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  return `${date}, ${time}`
}

export function formatSeats(booking: Booking): string {
  return booking.seats.map((s) => `ряд ${s.row}, место ${s.number}`).join('; ')
}

function BookingCard({
  booking,
  session,
  nowTs,
}: {
  booking: Booking
  session: Session | undefined
  nowTs: number
}) {
  const { cancelBooking } = useBookingStore()
  const status = effectiveStatus(booking, nowTs)
  const cancellable =
    status === 'pending' ||
    (status === 'paid' && session !== undefined && canCancelPaid(nowTs, session.startAt))
  return (
    <li>
      <Card className="transition-colors hover:bg-accent">
        <CardContent className="space-y-1 p-4">
          <Link to={`/booking/${booking.id}`} className="block space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{session?.movieTitle ?? 'Сеанс'}</span>
              <Badge variant={status === 'paid' ? 'default' : 'secondary'}>
                {STATUS_LABELS[status]}
              </Badge>
            </div>
            {session && (
              <div className="text-sm text-muted-foreground">
                {formatSessionTime(session.startAt)}
              </div>
            )}
            <div className="text-sm">{formatSeats(booking)}</div>
            <div className="text-sm font-medium">{formatPrice(booking.totalPrice)}</div>
          </Link>
          {cancellable && (
            <Button
              variant="outline"
              size="sm"
              className="mt-2"
              onClick={() => cancelBooking(booking.id)}
            >
              Отменить
            </Button>
          )}
        </CardContent>
      </Card>
    </li>
  )
}

export function MyBookingsPage() {
  const { state, sessions, now } = useBookingStore()

  const withSessions = state.bookings.map((booking) => ({
    booking,
    session: sessions.find((s) => s.id === booking.sessionId),
  }))
  // R19: сначала предстоящие по возрастанию начала, затем прошедшие по убыванию
  const upcoming = withSessions
    .filter((x) => x.session && x.session.startAt >= now)
    .sort((a, b) => a.session!.startAt - b.session!.startAt)
  const past = withSessions
    .filter((x) => !x.session || x.session.startAt < now)
    .sort((a, b) => (b.session?.startAt ?? 0) - (a.session?.startAt ?? 0))
  const ordered = [...upcoming, ...past]

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Мои брони</h1>
      {ordered.length === 0 && <p className="text-muted-foreground">У вас пока нет броней</p>}
      <ul className="space-y-2">
        {ordered.map(({ booking, session }) => (
          <BookingCard key={booking.id} booking={booking} session={session} nowTs={now} />
        ))}
      </ul>
    </div>
  )
}
