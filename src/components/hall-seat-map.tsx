import { cn } from '@/lib/utils'
import { HALL_ROWS, SEATS_PER_ROW, seatKey, type Seat } from '@/lib/types'

export type SeatState = 'free' | 'occupied' | 'selected'

interface HallSeatMapProps {
  occupiedKeys: Set<string>
  selectedKeys: Set<string>
  onToggle: (seat: Seat) => void
}

const stateStyles: Record<SeatState, string> = {
  free: 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300',
  occupied: 'bg-muted text-muted-foreground/40 border-transparent cursor-not-allowed',
  selected: 'bg-primary text-primary-foreground border-primary',
}

export function seatStateOf(
  seat: Seat,
  occupiedKeys: Set<string>,
  selectedKeys: Set<string>,
): SeatState {
  const key = seatKey(seat)
  if (occupiedKeys.has(key)) return 'occupied'
  if (selectedKeys.has(key)) return 'selected'
  return 'free'
}

export function HallSeatMap({ occupiedKeys, selectedKeys, onToggle }: HallSeatMapProps) {
  return (
    <div className="space-y-2">
      <div className="rounded border bg-muted/50 py-1 text-center text-xs text-muted-foreground">
        Экран
      </div>
      <div
        role="group"
        aria-label="Схема зала"
        className="grid grid-cols-10 gap-1"
      >
        {Array.from({ length: HALL_ROWS }, (_, r) => r + 1).flatMap((row) =>
          Array.from({ length: SEATS_PER_ROW }, (_, n) => n + 1).map((number) => {
            const seat = { row, number }
            const state = seatStateOf(seat, occupiedKeys, selectedKeys)
            return (
              <button
                key={seatKey(seat)}
                type="button"
                aria-label={`Ряд ${row}, место ${number}`}
                aria-pressed={state === 'selected'}
                disabled={state === 'occupied'}
                onClick={() => onToggle(seat)}
                className={cn(
                  'aspect-square rounded border text-[10px] font-medium sm:text-xs',
                  stateStyles[state],
                )}
              >
                {number}
              </button>
            )
          }),
        )}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded border border-emerald-300 bg-emerald-100" />
          свободно
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded bg-muted" />
          занято
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded bg-primary" />
          выбрано
        </span>
      </div>
    </div>
  )
}
