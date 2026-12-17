// The wording and timing rules for class alerts. No imports, so it is easy to test.

export type AlertKind = "work" | "notice" | "chat" | "graded" | "recitation"

/** True from 22:00 up to 04:30 in Nigeria (no daylight saving there). */
export function inQuietHours(now: Date): boolean {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Lagos", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(now)
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0)
  const minutes = h * 60 + m
  return minutes >= 22 * 60 || minutes < 4 * 60 + 30
}

/** "2 new messages, 1 new work". No names and no message text, ever. */
export function summarise(kinds: AlertKind[]): string {
  const n = (k: AlertKind) => kinds.filter((x) => x === k).length
  const plural = (c: number, one: string, many: string) => `${c} ${c === 1 ? one : many}`
  const parts: string[] = []
  if (n("work")) parts.push(plural(n("work"), "new work", "new work"))
  if (n("notice")) parts.push(plural(n("notice"), "new notice", "new notices"))
  if (n("chat")) parts.push(plural(n("chat"), "new message", "new messages"))
  if (n("graded")) parts.push(n("graded") === 1 ? "a recitation was marked" : `${n("graded")} recitations were marked`)
  if (n("recitation")) parts.push(plural(n("recitation"), "recitation to mark", "recitations to mark"))
  const text = parts.join(", ")
  return text.charAt(0).toUpperCase() + text.slice(1)
}

