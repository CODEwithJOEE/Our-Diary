"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUserAndCouple } from "@/lib/supabase/access";
import { cleanText, isIsoDate, isHexColor } from "@/lib/validation";

// No look-alike characters (0/O, 1/I) so codes are easy to read out loud.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// Cryptographically secure (Math.random is predictable).
function generateCode() {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

// ------------------------------------------------------------------
//  CREATE / JOIN COUPLE
// ------------------------------------------------------------------

export async function createInviteCode() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: existing } = await supabase
    .from("couples")
    .select("*")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .maybeSingle();

  if (existing) return existing;

  // Retry on the (unlikely) collision. Needs a UNIQUE constraint on
  // couples.invite_code to be fully safe — see the PR notes.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase
      .from("couples")
      .insert({ user_1: user.id, invite_code: generateCode() })
      .select()
      .single();

    if (!error) {
      revalidatePath("/");
      return data;
    }
    if (error.code !== "23505") throw new Error("Could not create invite code");
  }
  throw new Error("Could not create a unique invite code. Please try again.");
}

export async function joinCouple(code: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const formattedCode = String(code ?? "")
    .trim()
    .toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(formattedCode)) {
    return { error: "Invalid invite code. Please check and try again." };
  }

  const { data: existing } = await supabase
    .from("couples")
    .select("id")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .maybeSingle();

  if (existing) {
    return { error: "You are already connected to a couple space." };
  }

  const { data: couple } = await supabase
    .from("couples")
    .select("id, user_1, user_2")
    .eq("invite_code", formattedCode)
    .maybeSingle();

  if (!couple) {
    return { error: "Invalid invite code. Please check and try again." };
  }
  if (couple.user_1 === user.id) {
    return { error: "You created this invite code!" };
  }
  if (couple.user_2) {
    return { error: "This invite code has already been used." };
  }

  // `.is("user_2", null)` makes the claim atomic: if two people submit the
  // same code at the same time, only one update matches.
  const { data: joined, error: updateError } = await supabase
    .from("couples")
    .update({ user_2: user.id })
    .eq("id", couple.id)
    .is("user_2", null)
    .select("id");

  if (updateError) {
    return { error: "Could not join. Please try again." };
  }
  if (!joined || joined.length === 0) {
    return { error: "This invite code has already been used." };
  }

  revalidatePath("/");
  return { success: true };
}

// ------------------------------------------------------------------
//  MOOD, BATTERY, MISS YOU, DATES
//  The user / partner slot is always derived from the session, never from
//  client arguments, so nobody can edit their partner's fields.
// ------------------------------------------------------------------

export async function updateStatusAction(
  coupleId: string,
  mood: string,
  battery: number,
) {
  const { supabase, couple, userKey } = await requireUserAndCouple();
  if (couple.id !== coupleId) throw new Error("Forbidden");

  const cleanMood = cleanText(mood, 40, "Mood");
  if (!Number.isInteger(battery) || battery < 0 || battery > 100) {
    throw new Error("Battery must be between 0 and 100");
  }

  const updateData =
    userKey === "user_1"
      ? { user_1_mood: cleanMood, user_1_battery: battery }
      : { user_2_mood: cleanMood, user_2_battery: battery };

  const { data, error } = await supabase
    .from("couples")
    .update(updateData)
    .eq("id", couple.id)
    .select("id");

  if (error) throw new Error("Failed to update status");
  if (!data || data.length === 0) throw new Error("Update was blocked");
  revalidatePath("/");
}

export async function sendMissYouAction(coupleId: string) {
  const { supabase, user, couple } = await requireUserAndCouple();
  if (couple.id !== coupleId) throw new Error("Forbidden");

  const { data, error } = await supabase
    .from("couples")
    .update({
      last_miss_you_by: user.id, // from the session, not from the client
      last_miss_you_at: new Date().toISOString(),
    })
    .eq("id", couple.id)
    .select("id");

  if (error) throw new Error("Failed to send");
  if (!data || data.length === 0) throw new Error("Update was blocked");
}

export async function updateCoupleSettings(
  coupleId: string,
  callsign: string,
  colors: {
    bgColor: string;
    cardColor: string;
    primaryColor: string;
    textColor: string;
  },
) {
  const { supabase, couple, userKey } = await requireUserAndCouple();
  if (couple.id !== coupleId) throw new Error("Forbidden");

  const cleanCallsign = cleanText(callsign, 30, "Call sign");
  for (const c of [
    colors?.bgColor,
    colors?.cardColor,
    colors?.primaryColor,
    colors?.textColor,
  ]) {
    if (!isHexColor(c)) throw new Error("Invalid color value");
  }

  const callsignField =
    userKey === "user_1" ? "user_1_callsign" : "user_2_callsign";

  const { data, error } = await supabase
    .from("couples")
    .update({
      [callsignField]: cleanCallsign,
      bg_color: colors.bgColor,
      card_color: colors.cardColor,
      primary_color: colors.primaryColor,
      text_color: colors.textColor,
    })
    .eq("id", couple.id)
    .select("id");

  if (error) throw new Error("Failed to save settings");
  if (!data || data.length === 0) throw new Error("Update was blocked");

  revalidatePath("/", "layout");
  return { success: true };
}

export async function updateCoupleDatesAction(
  coupleId: string,
  dates: { startDate: string; birthday: string },
) {
  const { supabase, couple, userKey } = await requireUserAndCouple();
  if (couple.id !== coupleId) throw new Error("Forbidden");

  // Empty means "not set" -> null (an empty string would break a date column).
  const startDate = dates?.startDate ? dates.startDate : null;
  const birthday = dates?.birthday ? dates.birthday : null;
  if (startDate !== null && !isIsoDate(startDate)) {
    throw new Error("Invalid start date");
  }
  if (birthday !== null && !isIsoDate(birthday)) {
    throw new Error("Invalid birthday");
  }

  const birthdayField =
    userKey === "user_1" ? "user_1_birthday" : "user_2_birthday";

  const { data, error } = await supabase
    .from("couples")
    .update({ start_date: startDate, [birthdayField]: birthday })
    .eq("id", couple.id)
    .select("id");

  if (error) throw new Error("Failed to save dates");
  if (!data || data.length === 0) throw new Error("Update was blocked");

  revalidatePath("/", "layout");
  return { success: true };
}
