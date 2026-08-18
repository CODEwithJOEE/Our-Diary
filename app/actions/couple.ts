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

// ------------------------------------------------------------------
//  SHARED HELPER: verify that the user belongs to the given couple
// ------------------------------------------------------------------
export async function verifyCoupleAccess(coupleId: string, userId: string) {
  const supabase = await getSupabase();
  const { data: couple, error } = await supabase
    .from("couples")
    .select("id")
    .or(`user_1.eq.${userId},user_2.eq.${userId}`)
    .eq("id", coupleId)
    .single();

  if (error || !couple) {
    throw new Error("You do not have access to this couple space");
  }
  return couple;
}

// ------------------------------------------------------------------
//  CREATE / JOIN COUPLE
// ------------------------------------------------------------------

export async function createInviteCode() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  // Check if user already has a couple
  const { data: existing } = await supabase
    .from("couples")
    .select("*")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .single();

  if (existing) {
    // Return the existing couple (so the UI can show the code)
    return existing;
  }

  // No existing couple → create a new one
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

  // Check if user is already in a couple
  const { data: existing } = await supabase
    .from("couples")
    .select("id")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .single();

  if (existing) {
    return { error: "You are already connected to a couple space." };
  }

  // Find the couple with this invite code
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

// ------------------------------------------------------------------
//  MOOD, BATTERY, MISS YOU, DATES
// ------------------------------------------------------------------

export async function updateStatusAction(
  coupleId: string,
  userKey: "user_1" | "user_2",
  mood: string,
  battery: number,
) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // Verify access
  await verifyCoupleAccess(coupleId, user.id);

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

export async function sendMissYouAction(coupleId: string, userId: string) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // Verify access
  await verifyCoupleAccess(coupleId, user.id);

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

export async function updateCoupleDatesAction(
  coupleId: string,
  userKey: "user_1" | "user_2",
  dates: {
    startDate?: string;
    birthday?: string;
  },
) {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  // Verify access
  await verifyCoupleAccess(coupleId, user.id);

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
