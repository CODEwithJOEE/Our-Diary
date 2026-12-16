"use server";

import { revalidatePath } from "next/cache";
import { requireUserAndCouple } from "@/lib/supabase/access";
import { getYouTubeEmbedUrl } from "@/lib/utils";
import {
  cleanText,
  extractMemoryPath,
  isOwnedPath,
  validateImageUrls,
} from "@/lib/validation";

function cleanYoutubeUrl(url: string | undefined): string | null {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return null;
  if (trimmed.length > 300 || !getYouTubeEmbedUrl(trimmed)) {
    throw new Error("Please enter a valid YouTube link");
  }
  return trimmed;
}

// ------------------------------------------------------------------
//  CREATE ENTRY
// ------------------------------------------------------------------

export async function createEntry(data: {
  title: string;
  content: string;
  mood: string;
  youtubeUrl?: string;
  imageUrls: string[];
}) {
  const { supabase, user, couple } = await requireUserAndCouple();

  const title = cleanText(data.title, 120, "Title");
  const content = cleanText(data.content, 5000, "Content");
  const mood = cleanText(data.mood, 40, "Mood");
  const youtubeUrl = cleanYoutubeUrl(data.youtubeUrl);

  const imageUrls = validateImageUrls(data.imageUrls, [user.id, couple.id]);

  const { error } = await supabase.from("entries").insert({
    couple_id: couple.id,
    user_id: user.id,
    title,
    content,
    mood,
    image_urls: imageUrls,
    youtube_url: youtubeUrl,
  });

  if (error) throw new Error("Failed to create entry");

  revalidatePath("/");
  revalidatePath("/memories");
  return { success: true };
}

// ------------------------------------------------------------------
//  CREATE PHOTO MEMORY (Memories page uploader)
// ------------------------------------------------------------------

export async function createMemoryEntry(data: {
  title: string;
  imageUrls: string[];
}) {
  const { supabase, user, couple } = await requireUserAndCouple();

  const title = cleanText(data.title, 120, "Title");
  const imageUrls = validateImageUrls(data.imageUrls, [user.id, couple.id], {
    min: 1,
  });

  const { error } = await supabase.from("entries").insert({
    couple_id: couple.id,
    user_id: user.id,
    title,
    content: "Uploaded photo memory 📸",
    mood: "📸 Memory",
    image_url: imageUrls[0],
    image_urls: imageUrls,
  });

  if (error) throw new Error("Failed to save memory");

  revalidatePath("/");
  revalidatePath("/memories");
  return { success: true };
}

// ------------------------------------------------------------------
//  DELETE ENTRY (with storage cleanup)
// ------------------------------------------------------------------

export async function deleteEntry(entryId: string) {
  const { supabase, user, couple } = await requireUserAndCouple();

  // Only the author can delete their own entry.
  const { data: entry } = await supabase
    .from("entries")
    .select("id, image_urls, image_url")
    .eq("id", entryId)
    .eq("user_id", user.id)
    .eq("couple_id", couple.id)
    .maybeSingle();

  if (!entry) throw new Error("Entry not found");

  // Delete the row FIRST so a failure never leaves an entry with missing photos.
  const { data: deleted, error } = await supabase
    .from("entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", user.id)
    .select("id");

  if (error) throw new Error("Failed to delete entry");
  if (!deleted || deleted.length === 0) throw new Error("Delete was blocked");

  const urls: string[] = [
    ...(Array.isArray(entry.image_urls) ? entry.image_urls : []),
    ...(entry.image_url ? [entry.image_url] : []),
  ];
  const filePaths = Array.from(
    new Set(
      urls
        .map((u) => extractMemoryPath(u))
        .filter(
          (p): p is string => !!p && isOwnedPath(p, [user.id, couple.id]),
        ),
    ),
  );

  if (filePaths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from("memories")
      .remove(filePaths);
    if (storageError) {
      console.error("Storage cleanup failed:", storageError.message);
    }
  }

  revalidatePath("/");
  revalidatePath("/memories");
  return { success: true };
}

// ------------------------------------------------------------------
//  UPDATE ENTRY
// ------------------------------------------------------------------

export async function updateEntry(
  entryId: string,
  title: string,
  content: string,
  mood?: string,
  youtubeUrl?: string,
) {
  const { supabase, user, couple } = await requireUserAndCouple();

  const update: Record<string, unknown> = {
    title: cleanText(title, 120, "Title"),
    content: cleanText(content, 5000, "Content"),
    youtube_url: cleanYoutubeUrl(youtubeUrl),
  };
  if (mood !== undefined) update.mood = cleanText(mood, 40, "Mood");

  const { data, error } = await supabase
    .from("entries")
    .update(update)
    .eq("id", entryId)
    .eq("user_id", user.id)
    .eq("couple_id", couple.id)
    .select("id");

  if (error) throw new Error("Failed to update entry");
  if (!data || data.length === 0) throw new Error("Entry not found");

  revalidatePath("/");
  revalidatePath("/memories");
  return { success: true };
}

// ------------------------------------------------------------------
//  ADD COMMENT
// ------------------------------------------------------------------

export async function addComment(entryId: string, content: string) {
  const { supabase, user, couple } = await requireUserAndCouple();
  const text = cleanText(content, 500, "Comment");

  // The entry must belong to the user's own couple space.
  const { data: entry } = await supabase
    .from("entries")
    .select("id")
    .eq("id", entryId)
    .eq("couple_id", couple.id)
    .maybeSingle();
  if (!entry) throw new Error("You cannot comment on this entry");

  const { error } = await supabase.from("comments").insert({
    entry_id: entryId,
    user_id: user.id,
    content: text,
  });

  if (error) throw new Error("Failed to add comment");

  revalidatePath("/");
  return { success: true };
}
