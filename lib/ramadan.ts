// Ramadan start date and day counter.
// The start comes from the admin "Hijri override" (published month 9) when one
// exists, otherwise from the Umm al-Qura calendar built into the browser.

const DAY = 86400000

function localMidnight(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

/** Parse "YYYY-MM-DD" as a local date. */
export function parseDateOnly(s: string): Date {
  const [y, m, d] = s.split("-").map(Number)
  return new Date(y, m - 1, d)
}

/** Calendar estimate of 1 Ramadan: the current Ramadan if one is running, else the next. */
export function calendarRamadanStart(now = new Date()): Date {
  const fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric" })
  const today = localMidnight(now)
  for (let i = -30; i <= 400; i++) {
    const day = new Date(today.getTime() + i * DAY)
    const parts = fmt.formatToParts(day)
    const dd = Number(parts.find((p) => p.type === "day")?.value)
    const mm = Number(parts.find((p) => p.type === "month")?.value)
    if (mm === 9 && dd === 1) return day
  }
  return today
}

/** Day of Ramadan today (1-30), or 0 if Ramadan has not started yet. */
export function ramadanDay(start: Date, now = new Date()): number {
  const diff = Math.round((localMidnight(now).getTime() - localMidnight(start).getTime()) / DAY)
  if (diff < 0) return 0
  return Math.min(diff + 1, 30)
}
