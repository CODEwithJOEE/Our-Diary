"use client";

import { useState } from "react";
import EventCard from "@/app/calendar/EventCard";

export interface CalendarEvent {
  id: string;
  title: string;
  event_date: string;
  category: string;
  is_done?: boolean | null;
  [key: string]: unknown;
}

const dateOf = (e: CalendarEvent) => String(e.event_date).slice(0, 10);
const byDate = (a: CalendarEvent, b: CalendarEvent) =>
  dateOf(a).localeCompare(dateOf(b));

/**
 * Holds the events in local state so check / uncheck / edit / delete move
 * items between "Upcoming" and "Done" immediately, without waiting for (or
 * depending on) a server refresh. The server stays the source of truth:
 * whenever fresh data arrives from the page, it replaces the local copy.
 */
export default function EventList({
  events: serverEvents,
  couple,
  today,
}: {
  events: CalendarEvent[];
  couple: { card_color?: string } | null;
  today: string;
}) {
  const [events, setEvents] = useState<CalendarEvent[]>(serverEvents);
  const [lastServer, setLastServer] = useState(serverEvents);
  const [error, setError] = useState<string | null>(null);

  // Re-sync when the server sends new data (React's recommended pattern for
  // "adjusting state when a prop changes" — no effect needed).
  if (serverEvents !== lastServer) {
    setLastServer(serverEvents);
    setEvents(serverEvents);
  }

  const cardColor = couple?.card_color || "#FFFFFF";

  const patch = (id: string, changes: Partial<CalendarEvent>) =>
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...changes } : e)),
    );
  const remove = (id: string) =>
    setEvents((prev) => prev.filter((e) => e.id !== id));
  const restore = (event: CalendarEvent, message?: string) => {
    if (message) {
      setError(message);
      setTimeout(() => setError(null), 5000);
    }
    setEvents((prev) =>
      prev.some((e) => e.id === event.id)
        ? prev.map((e) => (e.id === event.id ? event : e))
        : [...prev, event],
    );
  };

  const sorted = [...events].sort(byDate);
  const upcoming = sorted.filter((e) => !e.is_done);
  const done = sorted.filter((e) => e.is_done).reverse(); // newest first

  if (events.length === 0) {
    return (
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
    );
  }

  return (
    <>
      {error && (
        <p
          role="alert"
          className="text-xs font-medium text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2"
        >
          {error}
        </p>
      )}
      <div className="space-y-3">
        {upcoming.length === 0 ? (
          <p className="text-xs opacity-60">All caught up! 🎉</p>
        ) : (
          upcoming.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              couple={couple}
              overdue={dateOf(event) < today}
              onPatch={patch}
              onRemove={remove}
              onRestore={restore}
            />
          ))
        )}
      </div>

      {done.length > 0 && (
        <div className="space-y-3 pt-2">
          <h2 className="text-lg font-serif font-bold">Done ✅</h2>
          {done.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              couple={couple}
              onPatch={patch}
              onRemove={remove}
              onRestore={restore}
            />
          ))}
        </div>
      )}
    </>
  );
}
