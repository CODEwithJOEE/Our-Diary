import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "../components/Navbar";
import MemoryUploader from "@/app/memories/MemoryUploader";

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

  // Fetch entries with images
  let photos: any[] = [];
  if (couple) {
    const { data } = await supabase
      .from("entries")
      .select("*")
      .eq("couple_id", couple.id)
      .not("image_url", "is", null)
      .order("created_at", { ascending: false });

    photos = data || [];
  }

  return (
    <div className="min-h-screen bg-cream-50 pb-24">
      {/* Header */}
      <header className="bg-white border-b border-cream-200 px-6 py-4 sticky top-0 z-40 shadow-sm flex items-center justify-between">
        <h1 className="text-xl font-serif font-bold text-charcoal-default">
          Memories Gallery 📸
        </h1>
      </header>

      <main className="max-w-md mx-auto p-6 space-y-6">
        {/* Photo Upload Component */}
        <MemoryUploader />

        {/* Gallery Grid */}
        <div className="space-y-4">
          <h2 className="text-lg font-serif font-bold text-charcoal-default">
            Captured Moments
          </h2>

          {photos.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-cream-100 text-center space-y-2">
              <p className="text-2xl">🖼️</p>
              <p className="text-sm font-semibold text-charcoal-default">
                No photos uploaded yet
              </p>
              <p className="text-xs text-charcoal-muted">
                Upload your favorite date pictures or special moments together!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative bg-white rounded-2xl overflow-hidden border border-cream-200 shadow-sm aspect-square"
                >
                  <img
                    src={photo.image_url}
                    alt={photo.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end">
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
          )}
        </div>
      </main>

      <Navbar />
    </div>
  );
}
