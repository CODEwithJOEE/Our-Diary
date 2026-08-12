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

  return (
    <div className="min-h-screen bg-cream-50 pb-24">
      {/* Header */}
      <header className="bg-white border-b border-cream-200 px-6 py-4 sticky top-0 z-40 shadow-sm flex items-center justify-between">
        <h1 className="text-xl font-serif font-bold text-charcoal-default">
          Our Timeline & Dates 📅
        </h1>
      </header>

      <main className="max-w-md mx-auto p-6 space-y-6">
        {/* Add Event Form */}
        <EventForm />

        {/* Events List */}
        <div className="space-y-4">
          <h2 className="text-lg font-serif font-bold text-charcoal-default">
            Upcoming Milestones
          </h2>

          {events.length === 0 ? (
            <div className="bg-white p-8 rounded-3xl border border-cream-100 text-center space-y-2">
              <p className="text-2xl">🗓️</p>
              <p className="text-sm font-semibold text-charcoal-default">
                No dates scheduled
              </p>
              <p className="text-xs text-charcoal-muted">
                Add date nights, anniversaries, or upcoming trips to your joint
                calendar!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map((event) => (
                <div
                  key={event.id}
                  className="bg-white p-4 rounded-2xl border border-cream-100 shadow-sm flex items-center justify-between"
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-semibold px-2 py-0.5 bg-rose-primary/10 text-rose-primary rounded-full">
                      {event.category}
                    </span>
                    <h3 className="font-serif font-bold text-charcoal-default text-sm">
                      {event.title}
                    </h3>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-mono font-bold text-charcoal-default block">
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

      <Navbar />
    </div>
  );
}
