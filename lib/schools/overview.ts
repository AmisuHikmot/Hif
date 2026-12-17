import { createAdminClient } from "@/lib/supabase/admin"

export type PersonRow = { id: string; name: string; username?: string; email?: string; classes: string[] }

const fullName = (p?: { first_name?: string | null; last_name?: string | null } | null) =>
  p ? [p.first_name, p.last_name].filter(Boolean).join(" ") : ""

/** Everything the school admin's overview shows, in one place. */
export async function schoolOverview(orgId: string) {
  const db = createAdminClient()
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const { data: classes } = await db.from("classes").select("id, name, level, term").eq("org_id", orgId).order("name")
  const classIds = (classes ?? []).map((c) => c.id as string)
  const none = classIds.length === 0
  const ids = none ? ["00000000-0000-0000-0000-000000000000"] : classIds
  const [people, work, waiting, notes, cm] = await Promise.all([
    db.from("org_members").select("role").eq("org_id", orgId).is("ended_at", null),
    db.from("assignments").select("id", { count: "exact", head: true }).in("class_id", ids).gte("created_at", weekAgo),
    db.from("recitation_submissions").select("id", { count: "exact", head: true }).in("class_id", ids).eq("status", "submitted"),
    db.from("class_announcements").select("id, class_id, body, created_at").in("class_id", ids).order("created_at", { ascending: false }).limit(5),
    db.from("class_members").select("class_id, role").in("class_id", ids).is("ended_at", null),
  ])
  const count = (r: string) => (people.data ?? []).filter((p) => p.role === r).length
  const teachersIn = new Map<string, number>()
  const pupilsIn = new Map<string, number>()
  for (const m of cm.data ?? []) {
    const map = m.role === "teacher" ? teachersIn : m.role === "student" ? pupilsIn : null
    if (map) map.set(m.class_id, (map.get(m.class_id) ?? 0) + 1)
  }
  return {
    classes: (classes ?? []).map((c) => ({
      ...c,
      teachers: teachersIn.get(c.id) ?? 0,
      pupils: pupilsIn.get(c.id) ?? 0,
    })),
    pupils: count("student"),
    teachers: count("teacher"),
    guardians: count("guardian"),
    workThisWeek: work.count ?? 0,
    awaitingMarking: waiting.count ?? 0,
    notices: notes.data ?? [],
  }
}

/** Teachers and pupils of the school, with the classes each belongs to. */
export async function schoolPeople(orgId: string) {
  const db = createAdminClient()
  const [{ data: members }, { data: classes }] = await Promise.all([
    db.from("org_members").select("user_id, role, username").eq("org_id", orgId).in("role", ["teacher", "student"]).is("ended_at", null),
    db.from("classes").select("id, name").eq("org_id", orgId),
  ])
  const ids = (members ?? []).map((m) => m.user_id as string)
  const cids = (classes ?? []).map((c) => c.id as string)
  const [{ data: profiles }, { data: cm }, { data: links }] = await Promise.all([
    ids.length ? db.from("profiles").select("id, first_name, last_name, email").in("id", ids) : Promise.resolve({ data: [] as { id: string; first_name: string | null; last_name: string | null; email: string | null }[] }),
    cids.length ? db.from("class_members").select("class_id, user_id").in("class_id", cids).is("ended_at", null) : Promise.resolve({ data: [] as { class_id: string; user_id: string }[] }),
    db.from("guardian_links").select("guardian_email").eq("org_id", orgId),
  ])
  const className = new Map((classes ?? []).map((c) => [c.id as string, c.name as string]))
  const build = (role: string): PersonRow[] =>
    (members ?? [])
      .filter((m) => m.role === role)
      .map((m) => {
        const p = profiles?.find((x) => x.id === m.user_id)
        return {
          id: m.user_id as string,
          name: fullName(p) || "—",
          username: m.username ?? undefined,
          email: role === "teacher" ? (p?.email ?? undefined) : undefined,
          classes: (cm ?? []).filter((c) => c.user_id === m.user_id).map((c) => className.get(c.class_id) ?? "").filter(Boolean),
        }
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  const guardians = new Set((links ?? []).map((l) => (l.guardian_email as string | null)?.toLowerCase()).filter(Boolean) as string[])
  return { teachers: build("teacher"), pupils: build("student"), guardians: [...guardians].sort() }
}
