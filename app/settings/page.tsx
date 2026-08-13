import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "../components/Navbar";
import SettingsClient from "@/app/settings/SettingsClient";

export default async function SettingsPage() {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Get couple space details
  const { data: couple } = await supabase
    .from("couples")
    .select("*")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .single();

  return (
    <>
      <SettingsClient user={user} couple={couple} />
      <Navbar />
    </>
  );
}
