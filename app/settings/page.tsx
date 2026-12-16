import type { Entry } from "@/types/database";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ThemeSync from "@/app/components/ThemeSync";
import Navbar from "../components/Navbar";
import SettingsClient from "@/app/settings/SettingsClient";

export default async function SettingsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Get couple space details
  const { data: couple } = await supabase
    .from("couples")
    .select("*")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .maybeSingle();

  // ✅ Get entries for PDF export
  let entries: Entry[] = [];
  if (couple) {
    const { data } = await supabase
      .from("entries")
      .select("*")
      .eq("couple_id", couple.id)
      .order("created_at", { ascending: false });
    entries = data || [];
  }

  return (
    <>
      <ThemeSync couple={couple} />
      <SettingsClient user={user} couple={couple} entries={entries} />
      <Navbar couple={couple} />
    </>
  );
}
