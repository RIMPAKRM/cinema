import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { dayOffsetOf } from '@/data/sessions'
import { canCreateBooking } from '@/lib/deadlines'
import type { Session } from '@/lib/types'
import { useBookingStore } from '@/store/booking-store'

const DAY_LABELS = ['Сегодня', 'Завтра', 'Послезавтра']

function formatTime(startAt: number): string {
  const d = new Date(startAt)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function formatDate(startAt: number): string {
  return new Date(startAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
}

function SessionCard({ session, nowTs }: { session: Session; nowTs: number }) {
  const closed = !canCreateBooking(nowTs, session.startAt)
  return (
    <li>
      <Link to={`/session/${session.id}`} className="block">
        <Card className="transition-colors hover:bg-accent">
          <CardContent className="flex items-center justify-between gap-2 p-4">
            <div>
              <div className="font-semibold">{session.movieTitle}</div>
              <div className="text-sm text-muted-foreground">
                {formatDate(session.startAt)}, {formatTime(session.startAt)}
              </div>
            </div>
            {closed && <Badge variant="secondary">Бронирование закрыто</Badge>}
          </CardContent>
        </Card>
      </Link>
    </li>
  )
}

export function SessionsPage() {
  const { sessions, now } = useBookingStore()
  const groups = DAY_LABELS.map((label, offset) => ({
    label,
    items: sessions
      .filter((s) => dayOffsetOf(s.startAt, now) === offset)
      .sort((a, b) => a.startAt - b.startAt),
  }))

  const hasSessions = groups.some((group) => group.items.length > 0)

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Сеансы</h1>
      {!hasSessions && <p className="text-muted-foreground">Сеансов нет</p>}
      {groups.map(
        (group) =>
          group.items.length > 0 && (
            <section key={group.label}>
              <h2 className="mb-2 text-sm font-medium text-muted-foreground">{group.label}</h2>
              <ul className="space-y-2">
                {group.items.map((session) => (
                  <SessionCard key={session.id} session={session} nowTs={now} />
                ))}
              </ul>
            </section>
          ),
      )}
    </div>
  )
}
