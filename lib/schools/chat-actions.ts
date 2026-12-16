"use server"

import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { assertClassAccess } from "./guard"

const clean = (v: FormDataEntryValue | null, max: number) => String(v ?? "").trim().slice(0, max)

/**
 * Finds or starts a class chat. Only a teacher of the class (or the school admin)
 * can. "group" is the whole class; a pupil id is that pupil's line to the class's
 * teachers. Same rules as the app's database functions.
 */
export async function openClassChat(classId: string, with_: string): Promise<string> {
  const { userId, orgId } = await assertClassAccess(classId)
  const db = createAdminClient()
  const isGroup = with_ === "group"
  if (!isGroup) {
    const { data: m } = await db
      .from("class_members")
      .select("user_id")
      .eq("class_id", classId)
      .eq("user_id", with_)
      .eq("role", "student")
      .is("ended_at", null)
      .maybeSingle()
    if (!m) throw new Error("That pupil is not in this class")
  }
  const find = () => {
    const q = db.from("class_chat_threads").select("id").eq("class_id", classId).eq("kind", isGroup ? "group" : "direct")
    return (isGroup ? q : q.eq("student_id", with_)).maybeSingle()
  }
  const { data: existing } = await find()
  if (existing) return existing.id as string
  const { error } = await db.from("class_chat_threads").insert({
    org_id: orgId,
    class_id: classId,
    kind: isGroup ? "group" : "direct",
    student_id: isGroup ? null : with_,
    created_by: userId,
  })
  // Someone else may have just created it: that is fine, read it back.
  if (error && error.code !== "23505") throw new Error("Could not start the chat")
  const { data: made } = await find()
  if (!made) throw new Error("Could not start the chat")
  return made.id as string
}

async function threadClass(threadId: string) {
  const { data: t } = await createAdminClient().from("class_chat_threads").select("class_id").eq("id", threadId).single()
  if (!t) throw new Error("Chat not found")
  return t.class_id as string
}

export async function sendClassChat(formData: FormData) {
  const threadId = clean(formData.get("thread_id"), 60)
  const classId = await threadClass(threadId)
  const { userId, orgId } = await assertClassAccess(classId)
  const body = clean(formData.get("body"), 1000)
  if (!body) throw new Error("Write something first")
  const { error } = await createAdminClient()
    .from("class_chat_messages")
    .insert({ thread_id: threadId, author_id: userId, body })
  if (error) throw new Error("Could not send")
  revalidatePath(`/schools/${orgId}/classes/${classId}/chat`)
}

/** A teacher can remove any message in their class. */
export async function deleteClassChatMessage(formData: FormData) {
  const id = clean(formData.get("id"), 60)
  const db = createAdminClient()
  const { data: m } = await db.from("class_chat_messages").select("thread_id").eq("id", id).single()
  if (!m) return
  const classId = await threadClass(m.thread_id)
  const { userId, orgId } = await assertClassAccess(classId)
  await db.from("class_chat_messages").update({ deleted_at: new Date().toISOString(), deleted_by: userId }).eq("id", id).is("deleted_at", null)
  revalidatePath(`/schools/${orgId}/classes/${classId}/chat`)
}
