import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan"

// One calculation for the whole site, matching HIF App's default: Muslim World
// League angles with the standard (Shafi'i, Maliki, Hanbali) Asr. The choice
// of method for Nigeria is a proposal for the HIF Shariah Board to confirm, so
// it lives here in one place.
export const METHOD_LABEL = "Muslim World League"

export type Place = {
  name: string
  latitude: number
  longitude: number
  /** The place's clock, minutes ahead of UTC. Nigeria is West Africa Time, +60. */
  offsetMinutes: number
}

const WAT = 60

// Same list as HIF App.
export const NIGERIAN_CITIES: Place[] = [
  { name: "Lagos", latitude: 6.5244, longitude: 3.3792, offsetMinutes: WAT },
  { name: "Abuja", latitude: 9.0765, longitude: 7.3986, offsetMinutes: WAT },
  { name: "Kano", latitude: 12.0022, longitude: 8.592, offsetMinutes: WAT },
  { name: "Ilorin", latitude: 8.4966, longitude: 4.5421, offsetMinutes: WAT },
  { name: "Ibadan", latitude: 7.3775, longitude: 3.947, offsetMinutes: WAT },
  { name: "Sokoto", latitude: 13.0059, longitude: 5.2476, offsetMinutes: WAT },
  { name: "Maiduguri", latitude: 11.8311, longitude: 13.151, offsetMinutes: WAT },
  { name: "Port Harcourt", latitude: 4.8156, longitude: 7.0498, offsetMinutes: WAT },
]

export const DEFAULT_PLACE = NIGERIAN_CITIES[0]

export const PRAYERS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const
export type PrayerKey = (typeof PRAYERS)[number]

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: "Fajr",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
}

export type DayTimes = Record<PrayerKey | "sunrise", Date>

function parameters() {
  const p = CalculationMethod.MuslimWorldLeague()
  p.madhab = Madhab.Shafi
  return p
}

/**
 * Times for one calendar day at the place. The date is built from year, month
 * and day alone, so the answer does not depend on the visitor's timezone.
 */
export function timesOn(place: Place, year: number, month: number, day: number): DayTimes {
  const pt = new PrayerTimes(
    new Coordinates(place.latitude, place.longitude),
    new Date(year, month, day, 12),
    parameters(),
  )
  return { fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha }
}

/** The calendar date at the place at this instant. */
function placeDate(place: Place, now: Date) {
  const shifted = new Date(now.getTime() + place.offsetMinutes * 60_000)
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth(), day: shifted.getUTCDate() }
}

/** "05:33" on the place's clock. */
export function formatAt(place: Place, at: Date): string {
  const s = new Date(at.getTime() + place.offsetMinutes * 60_000)
  return `${String(s.getUTCHours()).padStart(2, "0")}:${String(s.getUTCMinutes()).padStart(2, "0")}`
}

export type PrayerEvent = { key: PrayerKey; at: Date }

export type PrayerState = {
  today: DayTimes
  current: PrayerEvent
  next: PrayerEvent
  /** 0 to 100: how far through the gap between current and next prayer. */
  progress: number
}

/**
 * Which prayer is current and which is next, working across midnight: before
 * Fajr the current prayer is last night's Isha, and after Isha the next one is
 * tomorrow's Fajr. Everything is compared as instants, so it is right for a
 * visitor in any timezone.
 */
export function prayerState(place: Place, now: Date = new Date()): PrayerState {
  const { year, month, day } = placeDate(place, now)
  const days = [-1, 0, 1].map((k) => timesOn(place, year, month, day + k))
  const events: PrayerEvent[] = days.flatMap((t) => PRAYERS.map((key) => ({ key, at: t[key] })))

  let idx = 0
  events.forEach((e, i) => {
    if (e.at.getTime() <= now.getTime()) idx = i
  })
  const current = events[idx]
  const next = events[Math.min(idx + 1, events.length - 1)]

  const span = next.at.getTime() - current.at.getTime()
  const progress = span > 0 ? Math.max(0, Math.min(100, ((now.getTime() - current.at.getTime()) / span) * 100)) : 0
  return { today: days[1], current, next, progress }
}
