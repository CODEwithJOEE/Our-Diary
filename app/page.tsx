import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PartnerSetup from "./components/PartnerSetup";
import EntryCard from "@/app/components/EntryCard";
import DashboardWidgets from "@/app/components/DashboardWidgets";
import NewEntryModal from "./components/NewEntryModal";
import Navbar from "./components/Navbar";
import { RealtimeWrapper } from "./components/RealtimeWrapper";
import { EntrySearch } from "@/app/components/EntrySearch"; // 👈 new import

export default async function HomePage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: couple } = await supabase
    .from("couples")
    .select("*")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .single();

  let entries: any[] = [];
  if (couple) {
    const { data } = await supabase
      .from("entries")
      .select("*, comments(*)")
      .eq("couple_id", couple.id)
      .order("created_at", { ascending: false })
      .limit(20);
    entries = data || [];
  }

  const bgColor = couple?.bg_color || "#FAF7F2";
  const cardColor = couple?.card_color || "#FFFFFF";
  const textColor = couple?.text_color || "#2D3436";
  const primaryColor = couple?.primary_color || "#E17055";

  return (
    <div
      className="min-h-screen pb-24 transition-colors duration-300"
      style={{ backgroundColor: bgColor, color: textColor }}
    >
      <header
        className="border-b border-black/5 px-6 py-4 sticky top-0 z-40 shadow-sm flex items-center justify-between backdrop-blur-md"
        style={{ backgroundColor: `${cardColor}EE` }}
      >
        <h1 className="text-xl font-serif font-bold">Our Diary 💕</h1>
        {couple && (
          <span className="text-xs bg-black/5 px-3 py-1 rounded-full font-mono">
            Code: {couple.invite_code}
          </span>
        )}
      </header>

      <main className="max-w-md mx-auto p-6 space-y-6">
        {!couple ? (
          <div
            className="p-8 rounded-3xl shadow-xl border border-black/5 text-center"
            style={{ backgroundColor: cardColor }}
          >
            <PartnerSetup existingCouple={null} userId={user.id} />
          </div>
        ) : (
          <>
            <RealtimeWrapper coupleId={couple.id}>
              <NewEntryModal couple={couple} />
              <DashboardWidgets couple={couple} user={user} />
              <div className="space-y-4">
                <h2 className="text-lg font-serif font-bold">Recent Entries</h2>
                {entries.length === 0 ? (
                  <div
                    className="p-8 rounded-3xl border border-black/5 text-center space-y-2 shadow-sm"
                    style={{ backgroundColor: cardColor }}
                  >
                    <p className="text-2xl">✍️</p>
                    <p className="text-sm font-semibold">No entries yet</p>
                    <p className="text-xs opacity-70">
                      Write your first memory above to kick start your shared
                      diary!
                    </p>
                  </div>
                ) : (
                  // 👇 Wrap with EntrySearch and pass primaryColor
                  <EntrySearch entries={entries} primaryColor={primaryColor}>
                    {(filteredEntries) =>
                      filteredEntries.map((entry) => {
                        const authorCallsign =
                          entry.user_id === couple.user_1
                            ? couple.user_1_callsign || "Babe 💕"
                            : couple.user_2_callsign || "Honey 🍯";
                        return (
                          <EntryCard
                            key={entry.id}
                            entry={entry}
                            currentUserId={user.id}
                            authorCallsign={authorCallsign}
                            couple={couple}
                          />
                        );
                      })
                    }
                  </EntrySearch>
                )}
              </div>
            </RealtimeWrapper>
          </>
        )}
      </main>

      <Navbar couple={couple} />
    </div>
  );
}
