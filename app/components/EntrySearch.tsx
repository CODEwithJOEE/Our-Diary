"use client";

import type { Couple, Entry } from "@/types/database";
import { useState, useMemo } from "react";
import { Search, X } from "lucide-react";
import EntryCard from "@/app/components/EntryCard";

const MOOD_FILTERS = [
  "All",
  "❤️ Loved",
  "😊 Happy",
  "☕ Cozy",
  "✨ Excited",
  "😴 Tired",
  "📸 Memory",
];

interface EntrySearchProps {
  entries: Entry[];
  primaryColor?: string;
  couple: Couple;
  currentUserId: string;
}

export function EntrySearch({
  entries,
  primaryColor = "#E17055",
  couple,
  currentUserId,
}: EntrySearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState("All");

  const filteredEntries = useMemo(() => {
    let filtered = entries;

    // Search by title or content
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (entry) =>
          entry.title?.toLowerCase().includes(query) ||
          entry.content?.toLowerCase().includes(query),
      );
    }

    // Filter by mood
    if (selectedMood !== "All") {
      filtered = filtered.filter((entry) => entry.mood === selectedMood);
    }

    return filtered;
  }, [entries, searchQuery, selectedMood]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 opacity-40" />
          <input
            type="text"
            placeholder="Search memories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2.5 text-sm border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 opacity-40 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 flex-wrap">
          {MOOD_FILTERS.map((mood) => (
            <button
              key={mood}
              onClick={() => setSelectedMood(mood)}
              className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all whitespace-nowrap border ${
                selectedMood === mood
                  ? "border-transparent text-white shadow-sm"
                  : "border-black/10 opacity-70 hover:opacity-100"
              }`}
              style={{
                backgroundColor:
                  selectedMood === mood ? primaryColor : "transparent",
              }}
            >
              {mood === "All" ? "All 📋" : mood}
            </button>
          ))}
        </div>
      </div>

      {/* Show count */}
      <div className="text-xs opacity-60">
        Showing {filteredEntries.length} of {entries.length} entries
      </div>

      {/* Entry Cards List */}
      <div className="space-y-4">
        {filteredEntries.map((entry) => {
          const authorCallsign =
            entry.user_id === couple.user_1
              ? couple.user_1_callsign || "Babe 💖"
              : couple.user_2_callsign || "Honey 🍯";

          return (
            <EntryCard
              key={entry.id}
              entry={entry}
              currentUserId={currentUserId}
              authorCallsign={authorCallsign}
              couple={couple}
            />
          );
        })}
      </div>
    </div>
  );
}
