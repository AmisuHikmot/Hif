import AdminShell from "@/components/schools/admin-shell"
import ResetPasswordButton from "@/components/schools/reset-password-button"
import { requireOrgRole } from "@/lib/schools/guard"
import { schoolPeople } from "@/lib/schools/overview"

export const dynamic = "force-dynamic"

export default async function PeoplePage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const { org } = await requireOrgRole(orgId, ["school_admin"], `/schools/${orgId}/people`)
  const { teachers, pupils, guardians } = await schoolPeople(orgId)
  return (
    <AdminShell orgId={orgId} orgName={org.name} active="people" title="People" intro="Teachers, pupils and guardians of this school.">
      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Teachers ({teachers.length})</h2>
        {teachers.length === 0 && <p className="text-sm text-muted-foreground">No teachers yet. Add them in the roster import.</p>}
        {teachers.map((t) => (
          <div key={t.id} className="rounded-lg border p-3 text-sm">
            <div className="font-medium">{t.name}</div>
            <div className="text-muted-foreground">
              {t.email ?? ""}
              {t.email ? " · " : ""}
              {t.classes.length ? t.classes.join(", ") : "No class yet"}
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Pupils ({pupils.length})</h2>
        {pupils.length === 0 && <p className="text-sm text-muted-foreground">No pupils yet. Import the roster to add them.</p>}
        {pupils.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
            <div>
              <div className="font-medium">{p.name}</div>
              <div className="text-muted-foreground">
                {p.username ? <span className="font-mono">{p.username}</span> : null}
                {p.username ? " · " : ""}
                {p.classes.length ? p.classes.join(", ") : "No class yet"}
              </div>
            </div>
            <ResetPasswordButton orgId={orgId} pupilId={p.id} />
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Guardians ({guardians.length})</h2>
        {guardians.length === 0 ? (
          <p className="text-sm text-muted-foreground">No guardians linked yet.</p>
        ) : (
          <p className="rounded-lg border p-3 text-sm text-muted-foreground">{guardians.join(", ")}</p>
        )}
      </section>
    </AdminShell>
  )
}
