import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Navbar from "../components/Navbar";
import EventForm from "@/app/calendar/EventForm";
import EventCard from "@/app/calendar/EventCard";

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
  // "Today" sa oras ng Pilipinas (UTC ang server ng Vercel)
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Manila",
  });
  const dateOf = (e: any) => String(e.event_date).slice(0, 10);

  const upcomingEvents = events.filter((e) => !e.is_done);
  const doneEvents = events.filter((e) => e.is_done).reverse(); // pinakabago muna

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
            <>
              <div className="space-y-3">
                {upcomingEvents.length === 0 ? (
                  <p className="text-xs opacity-60">All caught up! 🎉</p>
                ) : (
                  upcomingEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      couple={couple}
                      overdue={dateOf(event) < today}
                    />
                  ))
                )}
              </div>

              {doneEvents.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h2 className="text-lg font-serif font-bold">Done ✅</h2>
                  {doneEvents.map((event) => (
                    <EventCard key={event.id} event={event} couple={couple} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Navbar with couple settings passed */}
      <Navbar couple={couple} />
    </div>
  );
}
