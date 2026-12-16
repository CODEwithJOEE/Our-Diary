"use server";

import { revalidatePath } from "next/cache";
import { requireUserAndCouple } from "@/lib/supabase/access";
import { cleanText, isIsoDate } from "@/lib/validation";

export async function createEvent(data: {
  title: string;
  eventDate: string;
  category: string;
}) {
  const { supabase, user, couple } = await requireUserAndCouple();

  const title = cleanText(data.title, 120, "Title");
  const category = cleanText(data.category, 40, "Category");
  if (!isIsoDate(data.eventDate)) throw new Error("Invalid date");

  const { error } = await supabase.from("events").insert({
    couple_id: couple.id,
    user_id: user.id,
    title,
    event_date: data.eventDate,
    category,
  });

  if (error) throw new Error("Failed to create event");

  revalidatePath("/calendar");
  return { success: true };
}

// Loads the event and makes sure it belongs to the caller's couple space.
async function getOwnedEvent(eventId: string) {
  const { supabase, couple } = await requireUserAndCouple();

  const { data: existing } = await supabase
    .from("events")
    .select("id")
    .eq("id", eventId)
    .eq("couple_id", couple.id)
    .maybeSingle();
  if (!existing) throw new Error("Event not found");

  return supabase;
}

export async function updateEvent(
  eventId: string,
  data: { title: string; eventDate: string; category: string },
) {
  const title = cleanText(data.title, 120, "Title");
  const category = cleanText(data.category, 40, "Category");
  if (!isIsoDate(data.eventDate)) throw new Error("Invalid date");

  const supabase = await getOwnedEvent(eventId);

  const { data: updated, error } = await supabase
    .from("events")
    .update({ title, event_date: data.eventDate, category })
    .eq("id", eventId)
    .select("id");

  if (error) throw new Error("Failed to update event");
  // Kapag hinarang ng RLS, walang error pero 0 rows ang na-update
  if (!updated || updated.length === 0) {
    throw new Error("Update was blocked. Check your Supabase RLS policy.");
  }

  revalidatePath("/calendar");
  return { success: true };
}

export async function deleteEvent(eventId: string) {
  const supabase = await getOwnedEvent(eventId);

  const { data: deleted, error } = await supabase
    .from("events")
    .delete()
    .eq("id", eventId)
    .select("id");

  if (error) throw new Error("Failed to delete event");
  if (!deleted || deleted.length === 0) {
    throw new Error("Delete was blocked. Check your Supabase RLS policy.");
  }

  revalidatePath("/calendar");
  return { success: true };
}

export async function toggleEventDone(eventId: string, done: boolean) {
  const supabase = await getOwnedEvent(eventId);

  const { data, error } = await supabase
    .from("events")
    .update({
      is_done: Boolean(done),
      completed_at: done ? new Date().toISOString() : null,
    })
    .eq("id", eventId)
    .select("id");

  if (error) throw new Error("Failed to update event");
  if (!data || data.length === 0) {
    throw new Error("Update was blocked. Check your Supabase RLS policy.");
  }

  revalidatePath("/calendar");
  return { success: true };
}
