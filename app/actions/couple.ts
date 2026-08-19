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

  // Get couple data to find partner
  const { data: couple } = await supabase
    .from("couples")
    .select("*")
    .eq("id", coupleId)
    .single();

  if (!couple) throw new Error("Couple not found");

  // Determine partner ID and callsign
  const isUser1 = couple.user_1 === user.id;
  const partnerId = isUser1 ? couple.user_2 : couple.user_1;
  const userCallsign = isUser1
    ? couple.user_1_callsign || "Partner"
    : couple.user_2_callsign || "Partner";

  // Update the database
  const { error } = await supabase
    .from("couples")
    .update({
      last_miss_you_by: userId,
      last_miss_you_at: new Date().toISOString(),
    })
    .eq("id", coupleId);

  if (error) throw new Error(error.message);

  // ✅ Send push notification to partner
  if (partnerId) {
    await sendPushNotification(
      partnerId,
      "Miss You! 💕",
      `${userCallsign} just sent you a heart!`,
      "/",
    );
  }

  revalidatePath("/");
}

// Helper to send push notifications
async function sendPushNotification(
  userId: string,
  title: string,
  body: string,
  url: string = "/",
) {
  const supabase = await getSupabase();
  const { data: subscription } = await supabase
    .from("push_subscriptions")
    .select("subscription")
    .eq("user_id", userId)
    .single();

  if (!subscription) return;

  try {
    await fetch(process.env.NEXT_PUBLIC_APP_URL + "/api/notifications/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subscription: subscription.subscription,
        title,
        body,
        url,
      }),
    });
  } catch (error) {
    console.error("Failed to send push notification:", error);
  }
}
