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

// Generate a random 6-character code
function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export async function createInviteCode() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const code = generateCode();

  const { data, error } = await supabase
    .from("couples")
    .insert({
      user_1: user.id,
      invite_code: code,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/");
  return data;
}

export async function joinCouple(code: string) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const formattedCode = code.trim().toUpperCase();

  // Find the couple row with this code
  const { data: couple, error: findError } = await supabase
    .from("couples")
    .select("*")
    .eq("invite_code", formattedCode)
    .single();

  if (findError || !couple) {
    return { error: "Invalid invite code. Please check and try again." };
  }

  if (couple.user_1 === user.id) {
    return { error: "You created this invite code!" };
  }

  if (couple.user_2) {
    return { error: "This invite code has already been used." };
  }

  // Link user_2
  const { error: updateError } = await supabase
    .from("couples")
    .update({ user_2: user.id })
    .eq("id", couple.id);

  if (updateError) {
    return { error: updateError.message };
  }

  revalidatePath("/");
  return { success: true };
}

// -------------------------------------------------------------
// NEW ACTIONS: Mood, Battery, Miss You & Relationship Dates
// -------------------------------------------------------------

// 1. Update Mood & Social Battery
export async function updateStatusAction(
  coupleId: string,
  userKey: "user_1" | "user_2",
  mood: string,
  battery: number,
) {
  const supabase = await getSupabase();

  const updateData =
    userKey === "user_1"
      ? { user_1_mood: mood, user_1_battery: battery }
      : { user_2_mood: mood, user_2_battery: battery };

  const { error } = await supabase
    .from("couples")
    .update(updateData)
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

// 2. Send "Miss You" Signal
export async function sendMissYouAction(coupleId: string, userId: string) {
  const supabase = await getSupabase();

  const { error } = await supabase
    .from("couples")
    .update({
      last_miss_you_by: userId,
      last_miss_you_at: new Date().toISOString(),
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
  revalidatePath("/");
}

// 3. Update Relationship Start Date & Birthdays
export async function updateCoupleDatesAction(
  coupleId: string,
  userKey: "user_1" | "user_2",
  dates: {
    startDate?: string;
    birthday?: string;
  },
) {
  const supabase = await getSupabase();

  const updateData: any = {};
  if (dates.startDate) updateData.start_date = dates.startDate;
  if (dates.birthday) {
    if (userKey === "user_1") updateData.user_1_birthday = dates.birthday;
    else updateData.user_2_birthday = dates.birthday;
  }

  const { error } = await supabase
    .from("couples")
    .update(updateData)
    .eq("id", coupleId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  revalidatePath("/");
}
