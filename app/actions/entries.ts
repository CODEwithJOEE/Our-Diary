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

export async function createEntry(formData: FormData) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Unauthorized");

  const title = formData.get("title") as string;
  const content = formData.get("content") as string;
  const mood = formData.get("mood") as string;

  // Fetch the user's couple record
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
  });

  if (error) throw new Error(error.message);

  revalidatePath("/");
  return { success: true };
}
