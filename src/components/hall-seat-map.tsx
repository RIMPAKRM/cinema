import { cn } from '@/lib/utils'
import { HALL_ROWS, SEATS_PER_ROW, SOFA_ROW, seatKey, type Seat } from '@/lib/types'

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

function seatButton(seat: Seat, occupiedKeys: Set<string>, selectedKeys: Set<string>, onToggle: (seat: Seat) => void) {
  const state = seatStateOf(seat, occupiedKeys, selectedKeys)
  return (
    <button
      key={seatKey(seat)}
      type="button"
      aria-label={`Ряд ${seat.row}, место ${seat.number}`}
      aria-pressed={state === 'selected'}
      disabled={state === 'occupied'}
      onClick={() => onToggle(seat)}
      className={cn(
        'aspect-square rounded border text-[10px] font-medium sm:text-xs',
        stateStyles[state],
      )}
    >
      {seat.number}
    </button>
  )
}

/** Ряд 8 — диваны: пары (1,2)…(9,10) продаются только целиком (R25, R26) */
function sofaButtons(occupiedKeys: Set<string>, selectedKeys: Set<string>, onToggle: (seat: Seat) => void) {
  return [1, 3, 5, 7, 9].map((first) => {
    const pair = [
      { row: SOFA_ROW, number: first },
      { row: SOFA_ROW, number: first + 1 },
    ]
    const occupied = pair.some((s) => occupiedKeys.has(seatKey(s)))
    const selected = pair.every((s) => selectedKeys.has(seatKey(s)))
    const state: SeatState = occupied ? 'occupied' : selected ? 'selected' : 'free'
    return (
      <button
        key={`sofa-${first}`}
        type="button"
        aria-label={`Ряд ${SOFA_ROW}, диван ${first}–${first + 1}`}
        aria-pressed={selected}
        disabled={occupied}
        onClick={() => onToggle(pair[0])}
        className={cn(
          'col-span-2 rounded border py-2 text-[10px] font-medium sm:text-xs',
          stateStyles[state],
        )}
      >
        {first}–{first + 1}
      </button>
    )
  })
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
        {Array.from({ length: HALL_ROWS - 1 }, (_, r) => r + 1).flatMap((row) =>
          Array.from({ length: SEATS_PER_ROW }, (_, n) => n + 1).map((number) =>
            seatButton({ row, number }, occupiedKeys, selectedKeys, onToggle),
          ),
        )}
        {sofaButtons(occupiedKeys, selectedKeys, onToggle)}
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
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-6 rounded border border-emerald-300 bg-emerald-100" />
          ряд 8 — диваны парами
        </span>
      </div>
    </div>
  )
}
