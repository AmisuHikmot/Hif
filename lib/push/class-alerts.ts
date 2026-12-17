import { createAdminClient } from "@/lib/supabase/admin"
import { account, accessToken, sendToToken } from "@/lib/push/fcm"
import { inQuietHours, summarise, type AlertKind } from "@/lib/push/alert-text"

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Sends the queued class alerts (script 46). The house rules:
 *  - never in quiet hours (22:00 to 04:30, Nigeria time);
 *  - at most one push per person per 24 hours, as a short summary;
 *  - only to phones that switched on "My class" alerts.
 * Alerts that cannot be sent today stay queued for the next run.
 */

const chunks = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))

export async function flushClassAlerts(now = new Date()): Promise<{ sent: number; users: number; held?: string; skipped?: string }> {
  if (inQuietHours(now)) return { sent: 0, users: 0, held: "quiet hours" }
  const sa = account()
  if (!sa) return { sent: 0, users: 0, skipped: "Firebase is not configured" }
  const db = createAdminClient()

  const { data: pending } = await db
    .from("class_alerts")
    .select("id, user_id, kind")
    .is("sent_at", null)
    .order("created_at")
    .limit(3000)
  if (!pending?.length) return { sent: 0, users: 0 }

  const users = [...new Set(pending.map((p) => p.user_id as string))]
  const since = new Date(now.getTime() - DAY_MS).toISOString()

  // Anyone already pushed in the last 24 hours waits.
  const throttled = new Set<string>()
  for (const part of chunks(users, 150)) {
    const { data } = await db.from("class_alerts").select("user_id").eq("pushed", true).gte("sent_at", since).in("user_id", part)
    for (const r of data ?? []) throttled.add(r.user_id as string)
  }
  const eligible = users.filter((u) => !throttled.has(u))

  const phones = new Map<string, string[]>()
  for (const part of chunks(eligible, 150)) {
    const { data } = await db.from("device_tokens").select("token, user_id").in("user_id", part).contains("kinds", ["classwork"])
    for (const d of data ?? []) phones.set(d.user_id as string, [...(phones.get(d.user_id as string) ?? []), d.token as string])
  }

  let bearer: string | null = null
  let sent = 0
  const stamp = now.toISOString()
  for (const user of eligible) {
    const rows = pending.filter((p) => p.user_id === user)
    const ids = rows.map((r) => r.id as string)
    const tokens = phones.get(user)
    let pushed = false
    if (tokens?.length) {
      bearer ??= await accessToken(sa)
      const body = summarise(rows.map((r) => r.kind as AlertKind))
      for (const t of tokens) {
        const status = await sendToToken(sa, bearer, t, "My class", body, { type: "class" })
        if (status === 200) pushed = true
        else if (status === 404 || status === 400) await db.from("device_tokens").delete().eq("token", t)
      }
    }
    // Handled either way: sent, or dropped because the person has not opted in.
    for (const part of chunks(ids, 150)) await db.from("class_alerts").update({ sent_at: stamp, pushed }).in("id", part)
    if (pushed) sent++
  }

  // Housekeeping: handled alerts are not needed for long.
  await db.from("class_alerts").delete().lt("sent_at", new Date(now.getTime() - 14 * DAY_MS).toISOString())
  return { sent, users: eligible.length }
}
