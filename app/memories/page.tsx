import type { Entry } from "@/types/database";
import { themeFromCouple } from "@/lib/theme";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ThemeSync from "@/app/components/ThemeSync";
import Navbar from "../components/Navbar";
import MemoryUploader from "@/app/memories/MemoryUploader";
import MemoriesGallery from "@/app/memories/MemoriesGallery"; // ✅ Import new component

export default async function MemoriesPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Get couple space
  const { data: couple } = await supabase
    .from("couples")
    .select("*")
    .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
    .maybeSingle();

  // Fetch entries with photos
  let entries: Entry[] = [];
  if (couple) {
    const { data } = await supabase
      .from("entries")
      .select("*")
      .eq("couple_id", couple.id)
      .order("created_at", { ascending: false });
    entries = data || [];
  }

  // Dynamic Theme Colors
  const {
    bg: bgColor,
    card: cardColor,
    text: textColor,
    primary: primaryColor,
  } = themeFromCouple(couple);

  return (
    <div
      className="min-h-screen pb-24 transition-colors duration-300"
      style={{ backgroundColor: bgColor, color: textColor }}
    >
      <ThemeSync couple={couple} />
      {/* Header */}
      <header
        className="border-b border-black/5 px-6 py-4 sticky top-0 z-40 shadow-sm flex items-center justify-between backdrop-blur-md"
        style={{ backgroundColor: `${cardColor}EE` }}
      >
        <h1 className="text-xl font-serif font-bold">Memories Gallery 📸</h1>
      </header>

      <main className="max-w-md mx-auto p-6 space-y-6">
        {/* Photo Upload Component */}
        <MemoryUploader couple={couple} />

        {/* Gallery Section with Search & Filter */}
        <div className="space-y-4">
          <h2 className="text-lg font-serif font-bold">Captured Moments</h2>

          {entries.length === 0 ? (
            <div
              className="p-8 rounded-3xl border border-black/5 text-center space-y-2 shadow-sm"
              style={{ backgroundColor: cardColor }}
            >
              <p className="text-2xl">🖼️</p>
              <p className="text-sm font-semibold">No photos uploaded yet</p>
              <p className="text-xs opacity-70">
                Upload your favorite date pictures or special moments together!
              </p>
            </div>
          ) : (
            <MemoriesGallery
              entries={entries}
              primaryColor={primaryColor}
              cardColor={cardColor}
            />
          )}
        </div>
      </main>

      {/* Navbar with couple settings passed */}
      <Navbar couple={couple} />
    </div>
  );
}
