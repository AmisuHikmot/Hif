import { redirect } from "next/navigation"

// /membership has no page of its own; send people to the starting point.
export default function MembershipIndex() {
  redirect("/membership/who-can-join")
}
