import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"

// Public: the announced start of Ramadan (published Hijri month 9), if any.
export async function GET() {
  try {
    const since = new Date(Date.now() - 31 * 86400000).toISOString().slice(0, 10)
    const { data } = await createAdminClient()
      .from("hijri_month_starts")
      .select("starts_on")
      .eq("hijri_month", 9)
      .eq("published", true)
      .gte("starts_on", since)
      .order("starts_on", { ascending: true })
      .limit(1)
      .maybeSingle()
    return NextResponse.json(
      { startsOn: data?.starts_on ?? null },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    )
  } catch {
    return NextResponse.json({ startsOn: null })
  }
}
