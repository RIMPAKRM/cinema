import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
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
  const status = effectiveStatus(booking, nowTs)
  return (
    <li>
      <Link to={`/booking/${booking.id}`} className="block">
        <Card className="transition-colors hover:bg-accent">
          <CardContent className="space-y-1 p-4">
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
          </CardContent>
        </Card>
      </Link>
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
