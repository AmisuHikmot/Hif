import AdminShell from "@/components/schools/admin-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { requireOrgRole } from "@/lib/schools/guard"
import { saveRecitationSettings } from "@/lib/schools/recitations"
import { ORG_TYPES } from "@/lib/schools/org-types"

export const dynamic = "force-dynamic"

export default async function SettingsPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const { org } = await requireOrgRole(orgId, ["school_admin"], `/schools/${orgId}/settings`)
  const type = ORG_TYPES.find((t) => t.value === org.type)?.label ?? org.type
  return (
    <AdminShell orgId={orgId} orgName={org.name} active="settings" title="Settings">
      <section className="rounded-lg border p-4 text-sm">
        <h2 className="text-lg font-semibold">About this organisation</h2>
        <dl className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Name</dt><dd>{org.name}</dd></div>
          <div><dt className="text-muted-foreground">Type</dt><dd>{type}</dd></div>
          <div><dt className="text-muted-foreground">Contact email</dt><dd>{org.contact_email ?? "—"}</dd></div>
          <div><dt className="text-muted-foreground">Pupil seats</dt><dd>{org.seats}</dd></div>
          <div><dt className="text-muted-foreground">Pilot ends</dt><dd>{org.pilot_ends ? new Date(org.pilot_ends).toLocaleDateString("en-NG") : "—"}</dd></div>
        </dl>
        <p className="mt-3 text-muted-foreground">To change these, write to info@hif.com.ng.</p>
      </section>

      <form action={saveRecitationSettings} className="grid gap-2 rounded-lg border p-4 sm:grid-cols-3">
        <input type="hidden" name="org_id" value={orgId} />
        <div className="sm:col-span-3">
          <h2 className="text-lg font-semibold">Recitation recordings</h2>
          <p className="text-sm text-muted-foreground">How long a pupil’s recording is kept after the teacher grades it, and who may hear it.</p>
        </div>
        <label className="text-sm">
          Delete after (days, 30 to 180)
          <Input name="recording_days" type="number" min={30} max={180} defaultValue={org.recording_days ?? 90} required />
        </label>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="guardians_hear" defaultChecked={!!org.guardians_hear_recordings} />
          Guardians may hear their child’s recordings (they always see grades and comments)
        </label>
        <Button type="submit" className="w-fit">Save</Button>
      </form>
    </AdminShell>
  )
}
