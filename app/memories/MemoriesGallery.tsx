"use client";

import { useState, useMemo } from "react";
import { Search, X, Maximize2 } from "lucide-react";
import ImageLightbox from "@/app/components/ImageLightbox";

const MOOD_FILTERS = [
  "All",
  "❤️ Loved",
  "😊 Happy",
  "☕ Cozy",
  "✨ Excited",
  "😴 Tired",
  "📸 Memory",
];

interface Photo {
  id: string;
  title: string;
  image_url: string;
  created_at: string;
}

export default function MemoriesGallery({
  entries,
  primaryColor = "#E17055",
  cardColor = "#FFFFFF",
}: {
  entries: any[];
  primaryColor?: string;
  cardColor?: string;
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMood, setSelectedMood] = useState("All");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // Flatten entries into photos
  const photos = useMemo(() => {
    let filtered = entries;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(
        (entry) =>
          entry.title?.toLowerCase().includes(query) ||
          entry.content?.toLowerCase().includes(query),
      );
    }

    if (selectedMood !== "All") {
      filtered = filtered.filter((entry) => entry.mood === selectedMood);
    }

    return filtered.flatMap((entry) => {
      const urls =
        entry.image_urls || (entry.image_url ? [entry.image_url] : []);
      return urls.map((url: string, idx: number) => ({
        id: `${entry.id}-${idx}`,
        title: entry.title,
        image_url: url,
        created_at: entry.created_at,
      }));
    });
  }, [entries, searchQuery, selectedMood]);

  return (
    <div className="space-y-4">
      {/* Search Bar & Filters */}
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

      {/* Photos Grid */}
      {photos.length === 0 ? (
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
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {photos.map((photo, idx) => (
            <button
              type="button"
              key={photo.id}
              onClick={() => setActiveIndex(idx)}
              aria-label={`Preview photo: ${photo.title}`}
              className="group relative rounded-2xl overflow-hidden border border-black/5 shadow-sm aspect-square text-left cursor-zoom-in focus:outline-none focus-visible:ring-2"
              style={{ backgroundColor: cardColor }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.image_url}
                alt={photo.title}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity p-3 flex flex-col justify-end">
                <p className="text-white font-medium text-xs truncate">
                  {photo.title}
                </p>
                <p className="text-white/80 text-[10px]">
                  {new Date(photo.created_at).toLocaleDateString()}
                </p>
              </div>
              <span className="absolute top-2 right-2 p-1.5 rounded-full bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      )}

      {activeIndex !== null && (
        <ImageLightbox
          photos={photos.map((p) => ({
            url: p.image_url,
            title: p.title,
            date: new Date(p.created_at).toLocaleDateString(),
          }))}
          index={activeIndex}
          onClose={() => setActiveIndex(null)}
          onIndexChange={setActiveIndex}
        />
      )}
    </div>
  );
}
