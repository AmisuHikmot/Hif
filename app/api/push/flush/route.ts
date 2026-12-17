import { NextResponse } from "next/server"
import { flushClassAlerts } from "@/lib/push/class-alerts"

export const dynamic = "force-dynamic"

/**
 * Called every 15 minutes by the database schedule (and by Vercel Cron if you
 * want it). Sends due class alerts. Needs `Authorization: Bearer <secret>` where
 * the secret is PUSH_FLUSH_SECRET (or CRON_SECRET); with neither set it refuses.
 */
async function run(request: Request) {
  const secrets = [process.env.PUSH_FLUSH_SECRET, process.env.CRON_SECRET].filter((s): s is string => !!s)
  const auth = request.headers.get("authorization")
  if (!secrets.length || !auth || !secrets.some((s) => auth === `Bearer ${s}`)) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 })
  }
  try {
    return NextResponse.json(await flushClassAlerts())
  } catch {
    return NextResponse.json({ error: "Could not send" }, { status: 500 })
  }
}

export const GET = run
export const POST = run
