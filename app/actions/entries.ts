"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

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

// 1. Create Entry with Multiple Image Uploads
// Palitan ang lumang createEntry sa app/actions/entries.ts ng ganito:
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

// 2. Delete Entry (Tiyak na mabubura pati files sa Supabase Storage!)
export async function deleteEntry(entryId: string) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  // 1. Kunin muna ang entry sa Database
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

    // 2. Extract relative paths mula sa Public URLs
    const filePaths = urlsToDelete
      .map((fullUrl) => {
        try {
          // Binu-buo ang URL object
          const parsedUrl = new URL(fullUrl);
          const pathname = decodeURIComponent(parsedUrl.pathname);

          // Hanapin ang "memories/" sa pathname
          // Halimbawa ng pathname: /storage/v1/object/public/memories/USER_ID/FILENAME.png
          const parts = pathname.split("/memories/");
          if (parts.length > 1) {
            // Ang ibabalik ay: "USER_ID/FILENAME.png"
            return parts[1];
          }
        } catch (e) {
          console.error("URL parsing error:", e);
        }
        return null;
      })
      .filter((path): path is string => Boolean(path));

    console.log("Files to be removed from Storage:", filePaths);

    // 3. Subukang idelete sa Storage bucket ('memories')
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

  // 4. Burahin ang mismong entry sa Database Table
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

// 3. Update Entry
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

// 4. Add Comment Action
export async function addComment(entryId: string, content: string) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const { error } = await supabase.from("comments").insert({
    entry_id: entryId,
    user_id: user.id,
    content,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return { success: true };
}

// 5. Update Couple Settings (Callsigns & Custom Theme Colors)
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
