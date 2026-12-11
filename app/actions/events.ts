"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyCoupleAccess } from "./couple";

async function getEventForUser(eventId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: existing } = await supabase
    .from("events")
    .select("couple_id")
    .eq("id", eventId)
    .single();
  if (!existing) throw new Error("Event not found");

  // Parehong partner ay puwedeng mag-edit (shared ang calendar)
  await verifyCoupleAccess(existing.couple_id, user.id);

  return supabase;
}

export async function updateEvent(
  eventId: string,
  data: { title: string; eventDate: string; category: string },
) {
  const title = data.title.trim();
  if (!title) throw new Error("Title is required");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.eventDate)) {
    throw new Error("Invalid date");
  }

  const supabase = await getEventForUser(eventId);

  const { data: updated, error } = await supabase
    .from("events")
    .update({
      title,
      event_date: data.eventDate,
      category: data.category,
    })
    .eq("id", eventId)
    .select("id");

  if (error) throw new Error(error.message);
  // Kapag hinarang ng RLS, walang error pero 0 rows ang na-update
  if (!updated || updated.length === 0) {
    throw new Error("Update was blocked. Check your Supabase RLS policy.");
  }

  revalidatePath("/calendar");
  return { success: true };
}

export async function deleteEvent(eventId: string) {
  const supabase = await getEventForUser(eventId);

  const { data: deleted, error } = await supabase
    .from("events")
    .delete()
    .eq("id", eventId)
    .select("id");

  if (error) throw new Error(error.message);
  if (!deleted || deleted.length === 0) {
    throw new Error("Delete was blocked. Check your Supabase RLS policy.");
  }

  revalidatePath("/calendar");
  return { success: true };
}

export async function toggleEventDone(eventId: string, done: boolean) {
  const supabase = await getEventForUser(eventId);

  const { data, error } = await supabase
    .from("events")
    .update({
      is_done: done,
      completed_at: done ? new Date().toISOString() : null,
    })
    .eq("id", eventId)
    .select("id");

  if (error) throw new Error(error.message);
  if (!data || data.length === 0) {
    throw new Error("Update was blocked. Check your Supabase RLS policy.");
  }

  revalidatePath("/calendar");
  return { success: true };
}
