import Link from "next/link"
import SchoolShell from "@/components/schools/school-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { requireOrgRole } from "@/lib/schools/guard"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClass } from "@/lib/schools/actions"
import AdminShell from "@/components/schools/admin-shell"
import { schoolOverview } from "@/lib/schools/overview"

export const dynamic = "force-dynamic"

export default async function SchoolDashboard({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const { userId, role, org } = await requireOrgRole(orgId, ["school_admin", "teacher"], `/schools/${orgId}`)
  if (role === "school_admin") return <AdminOverview orgId={orgId} org={org} />
  const db = createAdminClient()
  const [{ data: classes }, { count: pupils }, { count: teachers }, { data: mine }] = await Promise.all([
    db.from("classes").select("id, name, level, term").eq("org_id", orgId).order("name"),
    db.from("org_members").select("user_id", { count: "exact", head: true }).eq("org_id", orgId).eq("role", "student").is("ended_at", null),
    db.from("org_members").select("user_id", { count: "exact", head: true }).eq("org_id", orgId).eq("role", "teacher").is("ended_at", null),
    db.from("class_members").select("class_id").eq("user_id", userId).eq("role", "teacher").is("ended_at", null),
  ])
  const mineIds = new Set((mine ?? []).map((m) => m.class_id))
  const visible = (classes ?? []).filter((c) => mineIds.has(c.id))
  return (
    <SchoolShell
      title={org.name}
      crumbs={[{ href: "/schools", label: "Schools" }]}
      intro="Teacher"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Pupils / seats" value={`${pupils ?? 0} / ${org.seats}`} />
        <Stat label="Teachers" value={String(teachers ?? 0)} />
        <Stat label="Pilot ends" value={org.pilot_ends ? new Date(org.pilot_ends).toLocaleDateString("en-NG") : "—"} />
      </div>

      <h2 className="text-xl font-semibold">Classes</h2>
      {visible.length === 0 && <p className="text-muted-foreground">No classes yet. Your school admin will add you to one.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((c) => (
          <Link key={c.id} href={`/schools/${orgId}/classes/${c.id}`} className="rounded-lg border p-4 hover:bg-muted">
            <div className="font-medium">{c.name}</div>
            <div className="text-sm text-muted-foreground">{[c.level, c.term].filter(Boolean).join(" · ") || "Open"}</div>
          </Link>
        ))}
      </div>

    </SchoolShell>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-4">
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  )
}

async function AdminOverview({ orgId, org }: { orgId: string; org: { name: string; seats: number; pilot_ends: string | null } }) {
  const o = await schoolOverview(orgId)
  const attention: string[] = []
  if (o.awaitingMarking > 0) attention.push(`${o.awaitingMarking} recitation${o.awaitingMarking > 1 ? "s" : ""} waiting to be marked`)
  for (const c of o.classes.filter((c) => c.teachers === 0)) attention.push(`${c.name} has no teacher yet`)
  if (org.seats > 0 && o.pupils / org.seats >= 0.9) attention.push(`${o.pupils} of ${org.seats} pupil seats used`)
  return (
    <AdminShell orgId={orgId} orgName={org.name} active="overview" title={org.name} intro="School overview">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Pupils / seats" value={`${o.pupils} / ${org.seats}`} />
        <Stat label="Teachers" value={String(o.teachers)} />
        <Stat label="Classes" value={String(o.classes.length)} />
        <Stat label="Work set this week" value={String(o.workThisWeek)} />
      </div>

      <section className="rounded-lg border p-4">
        <h2 className="text-lg font-semibold">Needs attention</h2>
        {attention.length === 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">Nothing needs you right now.</p>
        ) : (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {attention.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Classes</h2>
        {o.classes.length === 0 && <p className="text-muted-foreground">No classes yet. Import a roster or add a class below.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {o.classes.map((c) => (
            <Link key={c.id} href={`/schools/${orgId}/classes/${c.id}`} className="rounded-lg border p-4 hover:bg-muted">
              <div className="font-medium">{c.name}</div>
              <div className="text-sm text-muted-foreground">
                {[c.level, c.term].filter(Boolean).join(" · ")}
                {[c.level, c.term].some(Boolean) ? " · " : ""}
                {c.pupils} pupil{c.pupils === 1 ? "" : "s"} · {c.teachers} teacher{c.teachers === 1 ? "" : "s"}
              </div>
            </Link>
          ))}
        </div>
        <form action={createClass} className="grid gap-2 rounded-lg border p-4 sm:grid-cols-4">
          <input type="hidden" name="org_id" value={orgId} />
          <Input name="name" placeholder="Class name" required />
          <Input name="level" placeholder="Level (optional)" />
          <Input name="term" placeholder="Term (optional)" />
          <Button type="submit">Add class</Button>
        </form>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Recent notices</h2>
        {o.notices.length === 0 ? (
          <p className="text-sm text-muted-foreground">No notices yet.</p>
        ) : (
          o.notices.map((n) => (
            <div key={n.id} className="rounded-lg border p-3 text-sm">
              <p className="line-clamp-2">{n.body}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {o.classes.find((c) => c.id === n.class_id)?.name ?? ""} · {new Date(n.created_at).toLocaleDateString("en-NG")}
              </p>
            </div>
          ))
        )}
      </section>
    </AdminShell>
  )
}
