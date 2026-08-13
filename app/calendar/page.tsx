import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "../components/Navbar";
import EventForm from "@/app/calendar/EventForm";

export default async function CalendarPage() {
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

  let events: any[] = [];
  if (couple) {
    const { data } = await supabase
      .from("events")
      .select("*")
      .eq("couple_id", couple.id)
      .order("event_date", { ascending: true });

    events = data || [];
  }

  // Dynamic Theme Colors with Fallbacks
  const bgColor = couple?.bg_color || "#FAF7F2";
  const cardColor = couple?.card_color || "#FFFFFF";
  const textColor = couple?.text_color || "#2D3436";
  const primaryColor = couple?.primary_color || "#E17055";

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
        <h1 className="text-xl font-serif font-bold">
          Our Timeline & Dates 📅
        </h1>
      </header>

      <main className="max-w-md mx-auto p-6 space-y-6">
        {/* Add Event Form */}
        <EventForm couple={couple} />

        {/* Events List */}
        <div className="space-y-4">
          <h2 className="text-lg font-serif font-bold">Upcoming Milestones</h2>

          {events.length === 0 ? (
            <div
              className="p-8 rounded-3xl border border-black/5 text-center space-y-2 shadow-sm"
              style={{ backgroundColor: cardColor }}
            >
              <p className="text-2xl">🗓️</p>
              <p className="text-sm font-semibold">No dates scheduled</p>
              <p className="text-xs opacity-70">
                Add date nights, anniversaries, or upcoming trips to your joint
                calendar!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="p-4 rounded-2xl border border-black/5 shadow-sm flex items-center justify-between"
                  style={{ backgroundColor: cardColor }}
                >
                  <div className="space-y-1">
                    <span
                      className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: `${primaryColor}1A`,
                        color: primaryColor,
                      }}
                    >
                      {event.category}
                    </span>
                    <h3 className="font-serif font-bold text-sm">
                      {event.title}
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold block">
                      {new Date(event.event_date).toLocaleDateString(
                        undefined,
                        {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        },
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Navbar with couple settings passed */}
      <Navbar couple={couple} />
    </div>
  );
}
