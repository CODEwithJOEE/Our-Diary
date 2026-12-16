"use client";

import type { CalendarEvent, Couple } from "@/types/database";
import { errorMessage } from "@/lib/utils";
import { themeFromCouple } from "@/lib/theme";
import { EVENT_CATEGORIES } from "@/lib/validation";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Edit2, Trash2, Check, X, Circle, CheckCircle2 } from "lucide-react";
import {
  updateEvent,
  deleteEvent,
  toggleEventDone,
} from "@/app/actions/events";

const CATEGORIES: readonly string[] = EVENT_CATEGORIES;

export default function EventCard({
  event,
  couple,
  overdue = false,
  onPatch,
  onRemove,
  onRestore,
}: {
  event: CalendarEvent;
  couple: Couple | null;
  overdue?: boolean;
  // Instant (optimistic) updates owned by the parent list.
  onPatch: (id: string, changes: Record<string, unknown>) => void;
  onRemove: (id: string) => void;
  onRestore: (event: CalendarEvent, message?: string) => void;
}) {
  const router = useRouter();

  const {
    primary: primaryColor,
    card: cardColor,
    text: textColor,
  } = themeFromCouple(couple);

  // slice(0,10) para gumana kahit date o timestamp ang column type
  const dateOnly = String(event.event_date).slice(0, 10);

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(event.title);
  const [eventDate, setEventDate] = useState(dateOnly);
  const [category, setCategory] = useState(event.category);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Isama ang kasalukuyang category kahit wala sa listahan
  const categoryOptions = CATEGORIES.includes(event.category)
    ? CATEGORIES
    : [event.category, ...CATEGORIES];

  const formattedDate = new Date(dateOnly + "T00:00:00Z").toLocaleDateString(
    "en-US",
    { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" },
  );

  const handleCancel = () => {
    setTitle(event.title);
    setEventDate(dateOnly);
    setCategory(event.category);
    setError(null);
    setIsEditing(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const previous = event;
    try {
      onPatch(event.id, { title, event_date: eventDate, category });
      setIsEditing(false);
      await updateEvent(event.id, { title, eventDate, category });
      router.refresh();
    } catch (err) {
      onRestore(previous, errorMessage(err, "Failed to update"));
      setIsEditing(true);
      setError(errorMessage(err, "Failed to update"));
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDone = async () => {
    setLoading(true);
    setError(null);
    const previous = event;
    const nextDone = !event.is_done;
    try {
      // Move it between "Upcoming" and "Done" right away...
      onPatch(event.id, { is_done: nextDone });
      await toggleEventDone(event.id, nextDone);
      // ...then quietly sync with the server (e.g. partner's changes).
      router.refresh();
    } catch (err) {
      // put it back if the server refused
      onRestore(previous, errorMessage(err, "Failed to update"));
      setError(errorMessage(err, "Failed to update"));
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${event.title}"?`)) return;
    setLoading(true);
    setError(null);
    const previous = event;
    try {
      onRemove(event.id);
      await deleteEvent(event.id);
      router.refresh();
    } catch (err) {
      onRestore(previous, errorMessage(err, "Failed to delete"));
      setError(errorMessage(err, "Failed to delete"));
      setLoading(false);
    }
  };

  if (isEditing) {
    return (
      <form
        onSubmit={handleSave}
        className="p-4 rounded-2xl border border-black/5 shadow-sm space-y-3"
        style={{ backgroundColor: cardColor, color: textColor }}
      >
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categoryOptions.map((cat) => {
            const isSelected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className="text-xs px-3 py-1.5 rounded-full border transition-all whitespace-nowrap font-medium"
                style={{
                  backgroundColor: isSelected ? primaryColor : "transparent",
                  color: isSelected ? "#FFFFFF" : textColor,
                  borderColor: isSelected ? primaryColor : "rgba(0,0,0,0.1)",
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          className="w-full px-3 py-2 text-sm border border-black/10 rounded-xl focus:outline-none bg-transparent"
        />

        <input
          type="date"
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
          required
          className="w-full px-3 py-2 text-sm border border-black/10 rounded-xl focus:outline-none bg-transparent"
        />

        {error && <p className="text-xs text-red-500 font-medium">{error}</p>}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            aria-label="Cancel editing"
            className="p-2 bg-black/5 hover:bg-black/10 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="submit"
            disabled={loading}
            aria-label="Save changes"
            className="p-2 text-white rounded-lg disabled:opacity-50"
            style={{ backgroundColor: primaryColor }}
          >
            <Check className="w-4 h-4" />
          </button>
        </div>
      </form>
    );
  }

  return (
    <div
      className={`p-4 rounded-2xl border border-black/5 shadow-sm space-y-2 transition-opacity ${
        event.is_done ? "opacity-60" : ""
      }`}
      style={{ backgroundColor: cardColor, color: textColor }}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleToggleDone}
            disabled={loading}
            aria-label={event.is_done ? "Mark as not done" : "Mark as done"}
            className="shrink-0 disabled:opacity-50"
            style={{ color: event.is_done ? primaryColor : undefined }}
          >
            {event.is_done ? (
              <CheckCircle2 className="w-6 h-6" />
            ) : (
              <Circle className="w-6 h-6 opacity-40" />
            )}
          </button>

          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: `${primaryColor}1A`,
                  color: primaryColor,
                }}
              >
                {event.category}
              </span>
              {overdue && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  Passed
                </span>
              )}
            </div>
            <h3
              className={`font-serif font-bold text-sm truncate ${
                event.is_done ? "line-through" : ""
              }`}
            >
              {event.title}
            </h3>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="text-xs font-mono font-bold block">
            {formattedDate}
          </span>
          <div className="flex justify-end gap-1 mt-1">
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              disabled={loading}
              aria-label="Edit event"
              className="p-1.5 opacity-60 hover:opacity-100 hover:bg-black/5 rounded-lg transition-all"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={loading}
              aria-label="Delete event"
              className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
    </div>
  );
}
