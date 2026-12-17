import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react'
import { canCreateBooking, expiresAtFor, isExpired } from '@/lib/deadlines'
import { now as clockNow } from '@/lib/clock'
import { totalFor, totalWithDiscount } from '@/lib/pricing'
import { validateViewer } from '@/lib/validation'
import {
  MAX_SEATS_PER_BOOKING,
  seatKey,
  sofaPartnerOf,
  type Booking,
  type BookingStatus,
  type Seat,
  type Session,
  type Viewer,
} from '@/lib/types'
import { loadBookings, loadViewer, saveBookings, saveViewer } from './persistence'
import { transition, type BookingEvent } from './transitions'

export interface StoreState {
  bookings: Booking[]
  viewer: Viewer | null
}

export interface CreateInput {
  sessionId: string
  seats: Seat[]
  name: string
  phone: string
  isStudent?: boolean
}

export type CreateResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: string; unavailableSeats?: Seat[] }

// ---------- Производные (не хранятся, вычисляются) ----------

/** Ленивое автоснятие: pending физически остаётся pending, но читается как expired (R17) */
export function effectiveStatus(booking: Booking, nowTs: number): BookingStatus {
  if (booking.status === 'pending' && isExpired(nowTs, booking.expiresAt)) {
    return 'expired'
  }
  return booking.status
}

/** Занятые места сеанса: seed + брони с эффективным статусом pending/paid */
export function occupiedSeatKeys(
  session: Session,
  bookings: Booking[],
  nowTs: number,
): Set<string> {
  const keys = new Set(session.occupiedSeats.map(seatKey))
  for (const booking of bookings) {
    if (booking.sessionId !== session.id) continue
    const status = effectiveStatus(booking, nowTs)
    if (status === 'pending' || status === 'paid') {
      for (const seat of booking.seats) keys.add(seatKey(seat))
    }
  }
  return keys
}

// ---------- Чистая логика мутаций (тестируется без React) ----------

export function createBookingInState(
  state: StoreState,
  input: CreateInput,
  sessions: Session[],
  nowTs: number,
): { state: StoreState; result: CreateResult } {
  const session = sessions.find((s) => s.id === input.sessionId)
  if (!session) {
    return { state, result: { ok: false, error: 'Сеанс не найден' } }
  }
  if (!canCreateBooking(nowTs, session.startAt)) {
    return {
      state,
      result: { ok: false, error: 'Бронирование закрыто: до начала сеанса меньше 15 минут' },
    }
  }
  if (input.seats.length < 1 || input.seats.length > MAX_SEATS_PER_BOOKING) {
    return { state, result: { ok: false, error: 'В одной брони от 1 до 4 мест' } }
  }
  const validation = validateViewer(input.name, input.phone)
  if (!validation.ok) {
    return { state, result: { ok: false, error: 'Проверьте имя и телефон' } }
  }
  const occupied = occupiedSeatKeys(session, state.bookings, nowTs)
  const unavailableSeats = input.seats.filter((seat) => occupied.has(seatKey(seat)))
  if (unavailableSeats.length > 0) {
    return {
      state,
      result: { ok: false, error: 'Некоторые места уже заняты', unavailableSeats },
    }
  }
  // R25: диваны продаются только парами — каждое место ряда 8 в брони должно идти со своей половиной
  const inputKeys = new Set(input.seats.map(seatKey))
  const incompletePair = input.seats.find((seat) => {
    const partner = sofaPartnerOf(seat)
    return partner && !inputKeys.has(seatKey(partner))
  })
  if (incompletePair) {
    return {
      state,
      result: { ok: false, error: 'Диваны ряда 8 продаются только парами' },
    }
  }

  const booking: Booking = {
    id: crypto.randomUUID(),
    sessionId: session.id,
    seats: input.seats,
    viewerName: input.name.trim(),
    viewerPhone: input.phone,
    totalPrice: totalWithDiscount(totalFor(input.seats), input.isStudent ?? false, session.startAt),
    status: 'pending',
    createdAt: nowTs,
    expiresAt: expiresAtFor(nowTs),
  }
  // Д10: сохранённые данные обновляются при каждой успешной брони
  const next: StoreState = {
    bookings: [...state.bookings, booking],
    viewer: { name: input.name.trim(), phone: input.phone },
  }
  return { state: next, result: { ok: true, booking } }
}

export function applyEventToState(
  state: StoreState,
  bookingId: string,
  event: BookingEvent,
  sessions: Session[],
  nowTs: number,
): { state: StoreState; ok: boolean; error?: string } {
  const booking = state.bookings.find((b) => b.id === bookingId)
  if (!booking) return { state, ok: false, error: 'Бронь не найдена' }
  const session = sessions.find((s) => s.id === booking.sessionId)
  if (!session) return { state, ok: false, error: 'Сеанс не найден' }

  // expire — особое событие: материализует ленивый статус
  if (event === 'expire') {
    if (booking.status !== 'pending' || !isExpired(nowTs, booking.expiresAt)) {
      return { state, ok: false, error: 'Бронь ещё не истекла' }
    }
    return {
      state: {
        ...state,
        bookings: state.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: 'expired' as const, closedAt: b.expiresAt } : b,
        ),
      },
      ok: true,
    }
  }

  const result = transition(booking, event, { now: nowTs, sessionStartAt: session.startAt })
  if (!result.ok) return { state, ok: false, error: result.error }
  return {
    state: {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, status: result.status, closedAt: nowTs } : b,
      ),
    },
    ok: true,
  }
}

// ---------- React-обёртка ----------

interface StoreContextValue {
  state: StoreState
  sessions: Session[]
  now: number
  createBooking: (input: CreateInput) => CreateResult
  payBooking: (bookingId: string) => { ok: boolean; error?: string }
  cancelBooking: (bookingId: string) => { ok: boolean; error?: string }
}

const StoreContext = createContext<StoreContextValue | null>(null)

function reducer(_state: StoreState, action: { state: StoreState }): StoreState {
  return action.state
}

function initState(): StoreState {
  return { bookings: loadBookings(), viewer: loadViewer() }
}

export function BookingStoreProvider({
  sessions,
  children,
}: {
  sessions: Session[]
  children: ReactNode
}) {
  const [state, dispatch] = useReducer(reducer, { bookings: [], viewer: null }, initState)
  // Тик 1 с: форсирует переоценку производных (таймеры, автоснятие) на всех экранах
  const [nowTs, setNowTs] = useState(() => clockNow())
  useEffect(() => {
    const interval = setInterval(() => setNowTs(clockNow()), 1000)
    return () => clearInterval(interval)
  }, [])

  // Атомарная запись после каждой мутации
  useEffect(() => {
    saveBookings(state.bookings)
  }, [state.bookings])
  useEffect(() => {
    if (state.viewer) saveViewer(state.viewer)
  }, [state.viewer])

  const createBooking = useCallback(
    (input: CreateInput): CreateResult => {
      const { state: next, result } = createBookingInState(state, input, sessions, clockNow())
      if (result.ok) dispatch({ state: next })
      return result
    },
    [state, sessions],
  )

  const payBooking = useCallback(
    (bookingId: string) => {
      const r = applyEventToState(state, bookingId, 'pay', sessions, clockNow())
      if (r.ok) dispatch({ state: r.state })
      return { ok: r.ok, error: r.error }
    },
    [state, sessions],
  )

  const cancelBooking = useCallback(
    (bookingId: string) => {
      const r = applyEventToState(state, bookingId, 'cancel', sessions, clockNow())
      if (r.ok) dispatch({ state: r.state })
      return { ok: r.ok, error: r.error }
    },
    [state, sessions],
  )

  const value = useMemo(
    () => ({ state, sessions, now: nowTs, createBooking, payBooking, cancelBooking }),
    [state, sessions, nowTs, createBooking, payBooking, cancelBooking],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useBookingStore(): StoreContextValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useBookingStore вне BookingStoreProvider')
  return ctx
}
