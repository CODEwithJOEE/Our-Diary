"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { verifyCoupleAccess } from "./couple"; // 👈 imported helper

async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {}
        },
      },
    },
  );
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
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  // Fetch couple space
  const { data: couple } = await supabase
    .from("couples")
    .select("id")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .single();

  if (!couple) throw new Error("No couple space found");

  const { error } = await supabase.from("entries").insert({
    couple_id: couple.id,
    user_id: user.id,
    title: data.title,
    content: data.content,
    mood: data.mood,
    image_urls: data.imageUrls,
    youtube_url: data.youtubeUrl || null,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/");
  revalidatePath("/memories");
  return { success: true };
}

// ------------------------------------------------------------------
//  DELETE ENTRY (with storage cleanup)
// ------------------------------------------------------------------

export async function deleteEntry(entryId: string) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  // 1. Get the entry (only the owner can delete)
  const { data: entry, error: fetchError } = await supabase
    .from("entries")
    .select("image_urls, image_url")
    .eq("id", entryId)
    .eq("user_id", user.id)
    .single();

  if (fetchError) {
    console.error("Error fetching entry for deletion:", fetchError.message);
  }

  if (entry) {
    const urlsToDelete: string[] = [];

    if (entry.image_urls && Array.isArray(entry.image_urls)) {
      urlsToDelete.push(...entry.image_urls);
    }
    if (entry.image_url) {
      urlsToDelete.push(entry.image_url);
    }

    // Extract relative paths from public URLs
    const filePaths = urlsToDelete
      .map((fullUrl) => {
        try {
          const parsedUrl = new URL(fullUrl);
          const pathname = decodeURIComponent(parsedUrl.pathname);
          const parts = pathname.split("/memories/");
          if (parts.length > 1) {
            return parts[1];
          }
        } catch (e) {
          console.error("URL parsing error:", e);
        }
        return null;
      })
      .filter((path): path is string => Boolean(path));

    console.log("Files to be removed from Storage:", filePaths);

    if (filePaths.length > 0) {
      const { data: deleteData, error: storageError } = await supabase.storage
        .from("memories")
        .remove(filePaths);

      if (storageError) {
        console.error("Storage delete failed:", storageError.message);
      } else {
        console.log("Successfully removed from Storage:", deleteData);
      }
    }
  }

  // 4. Delete the entry from the database
  const { error } = await supabase
    .from("entries")
    .delete()
    .eq("id", entryId)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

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
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("entries")
    .update({ title, content, mood, youtube_url: youtubeUrl || null })
    .eq("id", entryId)
    .eq("user_id", user.id);

  if (error) throw new Error(error.message);

  revalidatePath("/");
  revalidatePath("/memories");
  return { success: true };
}

// ------------------------------------------------------------------
//  ADD COMMENT (with access verification)
// ------------------------------------------------------------------

export async function addComment(entryId: string, content: string) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // Get user's couple
  const { data: couple } = await supabase
    .from("couples")
    .select("id")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .single();
  if (!couple) throw new Error("No couple space found");

  // Verify the entry belongs to that couple
  const { data: entry } = await supabase
    .from("entries")
    .select("couple_id")
    .eq("id", entryId)
    .single();
  if (!entry || entry.couple_id !== couple.id) {
    throw new Error("You cannot comment on this entry");
  }

  // ✅ Insert the comment (was missing)
  const { error } = await supabase.from("comments").insert({
    entry_id: entryId,
    user_id: user.id,
    content,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return { success: true };
}

// ------------------------------------------------------------------
//  UPDATE COUPLE SETTINGS (with verification)
// ------------------------------------------------------------------

export async function updateCoupleSettings(
  coupleId: string,
  userKey: string,
  callsign: string,
  colors: {
    bgColor: string;
    cardColor: string;
    primaryColor: string;
    textColor: string;
  },
) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // Verify user belongs to this couple
  await verifyCoupleAccess(coupleId, user.id);

  const callsignField =
    userKey === "user_1" ? "user_1_callsign" : "user_2_callsign";

  const { error } = await supabase
    .from("couples")
    .update({
      [callsignField]: callsign,
      bg_color: colors.bgColor,
      card_color: colors.cardColor,
      primary_color: colors.primaryColor,
      text_color: colors.textColor,
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);

  revalidatePath("/", "layout");
  return { success: true };
}

// ------------------------------------------------------------------
//  UPDATE COUPLE DATES (FIX: Added missing export)
// ------------------------------------------------------------------

export async function updateCoupleDatesAction(
  coupleId: string,
  userKey: "user_1" | "user_2",
  dates: {
    startDate: string;
    birthday: string;
  },
) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // Verify user belongs to this couple
  await verifyCoupleAccess(coupleId, user.id);

  const birthdayField =
    userKey === "user_1" ? "user_1_birthday" : "user_2_birthday";

  const { error } = await supabase
    .from("couples")
    .update({
      start_date: dates.startDate,
      [birthdayField]: dates.birthday,
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);

  revalidatePath("/", "layout");
  return { success: true };
}
