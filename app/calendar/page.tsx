import type { CalendarEvent } from "@/types/database";
import { themeFromCouple } from "@/lib/theme";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ThemeSync from "@/app/components/ThemeSync";
import Navbar from "../components/Navbar";
import EventForm from "@/app/calendar/EventForm";
import EventList from "@/app/calendar/EventList";

export default async function CalendarPage() {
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

  let events: CalendarEvent[] = [];
  if (couple) {
    const { data } = await supabase
      .from("events")
      .select("*")
      .eq("couple_id", couple.id)
      .order("event_date", { ascending: true });

    events = data || [];
  }

  // Dynamic Theme Colors with Fallbacks
  const {
    bg: bgColor,
    card: cardColor,
    text: textColor,
    primary: primaryColor,
  } = themeFromCouple(couple);
  // "Today" sa oras ng Pilipinas (UTC ang server ng Vercel)
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Manila",
  });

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

          <EventList events={events} couple={couple} today={today} />
        </div>
      </main>

      {/* Navbar with couple settings passed */}
      <Navbar couple={couple} />
    </div>
  );
}
