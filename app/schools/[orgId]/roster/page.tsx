import AdminShell from "@/components/schools/admin-shell"
import RosterImport from "@/components/schools/roster-import"
import { requireOrgRole } from "@/lib/schools/guard"

export const dynamic = "force-dynamic"

export default async function RosterPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const { org } = await requireOrgRole(orgId, ["school_admin"], `/schools/${orgId}/roster`)
  return (
    <AdminShell orgId={orgId} orgName={org.name} active="roster" title="Import the roster">
      <RosterImport orgId={orgId} />
    </AdminShell>
  )
}
