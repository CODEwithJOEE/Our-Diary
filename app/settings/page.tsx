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
    <div className="min-h-screen bg-cream-50 pb-24">
      {/* Header */}
      <header className="bg-white border-b border-cream-200 px-6 py-4 sticky top-0 z-40 shadow-sm flex items-center justify-between">
        <h1 className="text-xl font-serif font-bold text-charcoal-default">
          Settings ⚙️
        </h1>
      </header>

      <main className="max-w-md mx-auto p-6 space-y-6">
        <SettingsClient user={user} couple={couple} />
      </main>

      <Navbar />
    </div>
  );
}
