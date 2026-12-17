import { NextResponse } from "next/server"
import { Resend } from "resend"

// TEMPORARY: sends one test code so we can see whether Resend delivers. Removed right after use.
export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const secret = process.env.PUSH_FLUSH_SECRET
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorised" }, { status: 401 })
  }
  const { to, from } = (await req.json()) as { to?: string; from?: string }
  if (!to || !to.includes("@") || !from) return NextResponse.json({ error: "to and from needed" }, { status: 400 })
  if (!process.env.RESEND_API_KEY) return NextResponse.json({ error: "RESEND_API_KEY is not set" }, { status: 500 })
  const code = String(Math.floor(100000 + Math.random() * 900000))
  const resend = new Resend(process.env.RESEND_API_KEY)
  const r = await resend.emails.send({
    from,
    to,
    subject: `HIF email test: your code is ${code}`,
    html: `<p>Assalamu alaykum.</p><p>This is a test from the HIF website. Your code is <b>${code}</b>.</p><p>Jazakumullahu khairan.</p>`,
  })
  return NextResponse.json({ code, id: r.data?.id ?? null, error: r.error ? { name: r.error.name, message: r.error.message } : null })
}
