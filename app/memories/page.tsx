import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "../components/Navbar";
import MemoryUploader from "@/app/memories/MemoryUploader";
import { EntrySearch } from "@/app/components/EntrySearch";

export default async function MemoriesPage() {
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

  // Fetch entries with photos
  let entries: any[] = [];
  if (couple) {
    const { data } = await supabase
      .from("entries")
      .select("*")
      .eq("couple_id", couple.id)
      .order("created_at", { ascending: false });
    entries = data || [];
  }

  // Dynamic Theme Colors
  const bgColor = couple?.bg_color || "#FAF7F2";
  const cardColor = couple?.card_color || "#FFFFFF";
  const textColor = couple?.text_color || "#2D3436";
  const primaryColor = couple?.primary_color || "#E17055";

  // Helper to flatten entries into photos
  const flattenPhotos = (entries: any[]) => {
    return entries.flatMap((entry) => {
      const urls =
        entry.image_urls || (entry.image_url ? [entry.image_url] : []);
      return urls.map((url: string, idx: number) => ({
        id: `${entry.id}-${idx}`,
        title: entry.title,
        image_url: url,
        created_at: entry.created_at,
        entryId: entry.id, // optional for debugging
      }));
    });
  };

  return (
    <div
      className="min-h-screen pb-24 transition-colors duration-300"
      style={{ backgroundColor: bgColor, color: textColor }}
    >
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
            <EntrySearch entries={entries} primaryColor={primaryColor}>
              {(filteredEntries) => {
                const photos = flattenPhotos(filteredEntries);
                if (photos.length === 0) {
                  return (
                    <div
                      className="p-8 rounded-3xl border border-black/5 text-center space-y-2 shadow-sm"
                      style={{ backgroundColor: cardColor }}
                    >
                      <p className="text-2xl">🔍</p>
                      <p className="text-sm font-semibold">No photos match</p>
                      <p className="text-xs opacity-70">
                        Try adjusting your search or filters.
                      </p>
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-2 gap-3">
                    {photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="group relative rounded-2xl overflow-hidden border border-black/5 shadow-sm aspect-square"
                        style={{ backgroundColor: cardColor }}
                      >
                        <img
                          src={photo.image_url}
                          alt={photo.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end">
                          <p className="text-white font-medium text-xs truncate">
                            {photo.title}
                          </p>
                          <p className="text-white/80 text-[10px]">
                            {new Date(photo.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              }}
            </EntrySearch>
          )}
        </div>
      </main>

      {/* Navbar with couple settings passed */}
      <Navbar couple={couple} />
    </div>
  );
}
