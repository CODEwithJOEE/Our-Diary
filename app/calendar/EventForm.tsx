"use client";

import type { Couple } from "@/types/database";
import { errorMessage } from "@/lib/utils";
import { themeFromCouple } from "@/lib/theme";
import { useState } from "react";
import { createEvent } from "@/app/actions/events";
import { EVENT_CATEGORIES } from "@/lib/validation";
import { useRouter } from "next/navigation";
import { CalendarPlus } from "lucide-react";

export default function EventForm({ couple }: { couple?: Couple | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [category, setCategory] = useState("Date Night");
  const router = useRouter();

  // Dynamic Theme Fallbacks
  const {
    primary: primaryColor,
    card: cardColor,
    text: textColor,
  } = themeFromCouple(couple);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !eventDate) return;
    setLoading(true);

    try {
      await createEvent({ title, eventDate, category });

      setTitle("");
      setEventDate("");
      setIsOpen(false);
      router.refresh();
    } catch (error) {
      alert(errorMessage(error, "Error creating event"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full py-3.5 text-white font-semibold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 text-sm active:scale-95"
          style={{ backgroundColor: primaryColor }}
        >
          <CalendarPlus className="w-4 h-4" /> Add Special Date
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-3xl border border-black/5 shadow-xl space-y-4 transition-colors"
          style={{ backgroundColor: cardColor, color: textColor }}
        >
          <h3 className="font-serif font-bold text-base">
            Add Date / Event 📅
          </h3>

          {/* Category Selector */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {EVENT_CATEGORIES.map((cat) => {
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
            placeholder="Event Title (e.g., Anniversary Dinner)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-4 py-2.5 text-sm border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />

          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
            className="w-full px-4 py-2.5 text-sm border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-1/2 py-2.5 bg-black/5 hover:bg-black/10 font-medium rounded-xl text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-1/2 py-2.5 text-white font-semibold rounded-xl text-xs disabled:opacity-50"
              style={{ backgroundColor: primaryColor }}
            >
              {loading ? "Saving..." : "Save Date"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
