"use server"

import { currentUserId, myMemberships } from "@/lib/schools/guard"

/** True when the signed-in person runs or teaches at an active school, so the dashboard can link to it. */
export async function hasSchoolAccess(): Promise<boolean> {
  const userId = await currentUserId()
  if (!userId) return false
  return (await myMemberships(userId)).some((m) => {
    const o = m.organizations as unknown as { status: string } | null
    return (m.role === "school_admin" || m.role === "teacher") && o?.status === "active"
  })
}
