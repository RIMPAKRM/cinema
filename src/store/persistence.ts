import type { Booking, Viewer } from '@/lib/types'

const BOOKINGS_KEY = 'cinema:v1:bookings'
const VIEWER_KEY = 'cinema:v1:viewer'
const SCHEMA_VERSION = 1

interface BookingsBlob {
  version: number
  bookings: Booking[]
}

interface ViewerBlob {
  version: number
  viewer: Viewer
}

function readJson(key: string): unknown {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/** Битый JSON или чужая версия → безопасный сброс к пустому состоянию, не падение */
export function loadBookings(): Booking[] {
  const data = readJson(BOOKINGS_KEY) as Partial<BookingsBlob> | null
  if (!data || data.version !== SCHEMA_VERSION || !Array.isArray(data.bookings)) {
    return []
  }
  return data.bookings
}

export function saveBookings(bookings: Booking[]): void {
  const blob: BookingsBlob = { version: SCHEMA_VERSION, bookings }
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(blob))
}

export function loadViewer(): Viewer | null {
  const data = readJson(VIEWER_KEY) as Partial<ViewerBlob> | null
  if (!data || data.version !== SCHEMA_VERSION || !data.viewer) {
    return null
  }
  return data.viewer
}

export function saveViewer(viewer: Viewer): void {
  const blob: ViewerBlob = { version: SCHEMA_VERSION, viewer }
  localStorage.setItem(VIEWER_KEY, JSON.stringify(blob))
}
