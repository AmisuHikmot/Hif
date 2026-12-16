import Link from "next/link"
import { notFound } from "next/navigation"
import SchoolShell from "@/components/schools/school-shell"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { requireOrgRole } from "@/lib/schools/guard"
import { createAdminClient } from "@/lib/supabase/admin"
import { deleteClassChatMessage, openClassChat, sendClassChat } from "@/lib/schools/chat-actions"

export const dynamic = "force-dynamic"

export default async function ClassChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgId: string; classId: string }>
  searchParams: Promise<{ with?: string }>
}) {
  const { orgId, classId } = await params
  const { with: withParam } = await searchParams
  const path = `/schools/${orgId}/classes/${classId}/chat`
  const { userId, role, org } = await requireOrgRole(orgId, ["school_admin", "teacher"], path)
  const db = createAdminClient()
  const { data: cls } = await db.from("classes").select("id, name").eq("id", classId).eq("org_id", orgId).single()
  if (!cls) notFound()
  if (role === "teacher") {
    const { data: mine } = await db.from("class_members").select("user_id").eq("class_id", classId).eq("user_id", userId).eq("role", "teacher").is("ended_at", null).maybeSingle()
    if (!mine) notFound()
  }

  const { data: members } = await db.from("class_members").select("user_id").eq("class_id", classId).eq("role", "student").is("ended_at", null)
  const studentIds = (members ?? []).map((m) => m.user_id as string)
  const { data: profiles } = await db.from("profiles").select("id, first_name, last_name").in("id", studentIds.length ? studentIds : ["00000000-0000-0000-0000-000000000000"])
  const nameOf = (id: string) => {
    const p = profiles?.find((x) => x.id === id)
    return (p ? [p.first_name, p.last_name].filter(Boolean).join(" ") : "") || "Pupil"
  }
  const pupils = studentIds.map((id) => ({ id, name: nameOf(id) })).sort((a, b) => a.name.localeCompare(b.name))

  const selected = withParam && (withParam === "group" || studentIds.includes(withParam)) ? withParam : "group"
  // Opening a chat is a teacher's act: it is made on first visit.
  const threadId = await openClassChat(classId, selected)
  const { data: msgs } = await db
    .from("class_chat_messages")
    .select("id, author_id, body, created_at")
    .eq("thread_id", threadId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100)
  const messages = (msgs ?? []).reverse()
  const authorIds = [...new Set(messages.map((m) => m.author_id as string))].filter((id) => !studentIds.includes(id))
  const { data: staff } = await db.from("profiles").select("id, first_name, last_name").in("id", authorIds.length ? authorIds : ["00000000-0000-0000-0000-000000000000"])
  const author = (id: string) => {
    if (studentIds.includes(id)) return nameOf(id)
    const p = staff?.find((x) => x.id === id)
    return (p ? [p.first_name, p.last_name].filter(Boolean).join(" ") : "") || "Teacher"
  }

  return (
    <SchoolShell
      title={`${cls.name}: chat`}
      crumbs={[
        { href: "/schools", label: "Schools" },
        { href: `/schools/${orgId}`, label: org.name },
        { href: `/schools/${orgId}/classes/${classId}`, label: cls.name },
      ]}
      intro="The class group, and a private line for each pupil. Every teacher of the class can see a pupil's private chat, so no child is ever alone with one adult."
    >
      <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
        <nav className="space-y-1">
          <Link href={`${path}?with=group`} className={`block rounded-md border px-3 py-2 text-sm ${selected === "group" ? "bg-muted font-medium" : ""}`}>
            Whole class
          </Link>
          {pupils.map((p) => (
            <Link key={p.id} href={`${path}?with=${p.id}`} className={`block rounded-md border px-3 py-2 text-sm ${selected === p.id ? "bg-muted font-medium" : ""}`}>
              {p.name}
            </Link>
          ))}
        </nav>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">{selected === "group" ? "Whole class" : `Private: ${nameOf(selected)}`}</h2>
          <div className="space-y-2 rounded-lg border p-3">
            {messages.length === 0 && <p className="text-sm text-muted-foreground">No messages yet. Open with salam.</p>}
            {messages.map((m) => (
              <div key={m.id} className="flex items-start justify-between gap-2">
                <p className="text-sm">
                  <span className="text-muted-foreground">{author(m.author_id)} · {new Date(m.created_at).toLocaleString("en-NG")}</span>
                  <br />
                  <span className="whitespace-pre-wrap">{m.body}</span>
                </p>
                <form action={deleteClassChatMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <Button size="sm" variant="ghost" type="submit">Delete</Button>
                </form>
              </div>
            ))}
          </div>
          <form action={sendClassChat} className="flex gap-2">
            <input type="hidden" name="thread_id" value={threadId} />
            <Input name="body" placeholder="Write a message" required maxLength={1000} />
            <Button type="submit">Send</Button>
          </form>
          <p className="text-xs text-muted-foreground">Reload the page to see new replies.</p>
        </section>
      </div>
    </SchoolShell>
  )
}
