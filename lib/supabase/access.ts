import { createClient } from "@/lib/supabase/server";

/**
 * Resolves the signed-in user and THEIR couple space from the session.
 * Server actions must use this instead of trusting ids sent by the client.
 *
 * Not a "use server" file on purpose: exports from "use server" files become
 * publicly callable endpoints.
 */
export async function requireUserAndCouple() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: couple } = await supabase
    .from("couples")
    .select("*")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .maybeSingle();
  if (!couple) throw new Error("No couple space found");

  const userKey: "user_1" | "user_2" =
    couple.user_1 === user.id ? "user_1" : "user_2";

  return { supabase, user, couple, userKey };
}
