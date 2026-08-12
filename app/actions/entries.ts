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

// 1. Create Entry (With Image & YouTube support)
export async function createEntry(formData: FormData) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const mood = formData.get("mood") as string;
  const youtubeUrl = formData.get("youtube_url") as string;
  const imageFile = formData.get("image") as File | null;

  let imageUrl = null;

  // Process photo upload if provided
  if (imageFile && imageFile.size > 0) {
    const fileExt = imageFile.name.split(".").pop();
    const filePath = `${user.id}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("memories")
      .upload(filePath, imageFile);

    if (!uploadError) {
      const { data: publicUrlData } = supabase.storage
        .from("memories")
        .getPublicUrl(filePath);
      imageUrl = publicUrlData.publicUrl;
    }
  }

  // Fetch couple record
  const { data: couple } = await supabase
    .from("couples")
    .select("id")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .single();

  if (!couple) throw new Error("No couple space found");

  const { error } = await supabase.from("entries").insert({
    couple_id: couple.id,
    user_id: user.id,
    title,
    content,
    mood,
    image_url: imageUrl,
    youtube_url: youtubeUrl || null,
  });

  if (error) throw new Error(error.message);

  revalidatePath("/");
  revalidatePath("/memories");
  return { success: true };
}

// 2. Delete Entry
export async function deleteEntry(entryId: string) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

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

// 3. Edit Entry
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
