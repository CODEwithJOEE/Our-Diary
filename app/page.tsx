import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PartnerSetup from "./components/PartnerSetup";
import Navbar from "./components/Navbar";
import NewEntryModal from "./components/NewEntryModal";
import EntryCard from "@/app/components/EntryCard";

export default async function HomePage() {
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

  // Get couple space
  const { data: couple } = await supabase
    .from("couples")
    .select("*")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .single();

  // Fetch entries if couple space exists
  let entries: any[] = [];
  if (couple) {
    const { data } = await supabase
      .from("entries")
      .select("*")
      .eq("couple_id", couple.id)
      .order("created_at", { ascending: false });

    entries = data || [];
  }

  return (
    <div className="min-h-screen bg-cream-50 pb-24">
      {/* Header */}
      <header className="bg-white border-b border-cream-200 px-6 py-4 sticky top-0 z-40 shadow-sm flex items-center justify-between">
        <h1 className="text-xl font-serif font-bold text-charcoal-default">
          Our Diary 💕
        </h1>
        {couple && (
          <span className="text-xs bg-cream-100 px-3 py-1 rounded-full text-charcoal-muted font-mono">
            Code: {couple.invite_code}
          </span>
        )}
      </header>

      <main className="max-w-md mx-auto p-6 space-y-6">
        {!couple ? (
          <div className="bg-white p-8 rounded-3xl shadow-xl border border-cream-100 text-center">
            <PartnerSetup existingCouple={null} userId={user.id} />
          </div>
        ) : (
          <>
            {/* Create Entry Component */}
            <NewEntryModal />

            {/* Entries Feed */}
            <div className="space-y-4">
              <h2 className="text-lg font-serif font-bold text-charcoal-default">
                Recent Entries
              </h2>

              {entries.length === 0 ? (
                <div className="bg-white p-8 rounded-3xl border border-cream-100 text-center space-y-2">
                  <p className="text-2xl">✍️</p>
                  <p className="text-sm font-semibold text-charcoal-default">
                    No entries yet
                  </p>
                  <p className="text-xs text-charcoal-muted">
                    Write your first memory above to kick start your shared
                    diary!
                  </p>
                </div>
              ) : (
                /* NOTE: Clean entry rendering using EntryCard */
                entries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    currentUserId={user.id}
                  />
                ))
              )}
            </div>
          </>
        )}
      </main>

      <Navbar />
    </div>
  );
}
