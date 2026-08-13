"use client";

import { useState } from "react";
import { createEntry } from "@/app/actions/entries";
import { Plus, Music, Image as ImageIcon } from "lucide-react";

export default function NewEntryModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mood, setMood] = useState("❤️ Loved");
  const [selectedCount, setSelectedCount] = useState(0);

  const moods = ["❤️ Loved", "😊 Happy", "☕ Cozy", "✨ Excited", "😴 Tired"];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("mood", mood);

    try {
      await createEntry(formData);
      setIsOpen(false);
      setSelectedCount(0);
    } catch (err: any) {
      alert(err.message || "Failed to create entry");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full py-4 bg-rose-primary hover:bg-rose-600 text-white font-semibold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2"
        >
          <Plus className="w-5 h-5" /> Write New Journal Entry
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-3xl border border-cream-100 shadow-xl space-y-4"
        >
          <h3 className="font-serif font-bold text-lg text-charcoal-default">
            New Memory ✍️
          </h3>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {moods.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMood(m)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all whitespace-nowrap ${
                  mood === m
                    ? "bg-rose-primary text-white border-rose-primary font-medium"
                    : "bg-cream-50 text-charcoal-muted border-cream-200"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <input
            name="title"
            type="text"
            placeholder="Title (e.g., Coffee date at the beach)"
            required
            className="w-full px-4 py-2.5 text-sm border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-primary/50"
          />

          <textarea
            name="content"
            rows={3}
            placeholder="What made today special?..."
            required
            className="w-full px-4 py-2.5 text-sm border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-primary/50"
          />

          <div className="relative">
            <Music className="w-4 h-4 absolute left-3.5 top-3 text-charcoal-muted" />
            <input
              name="youtube_url"
              type="url"
              placeholder="YouTube Song Link (optional) 🎵"
              className="w-full pl-10 pr-4 py-2.5 text-xs border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-primary/50"
            />
          </div>

          <div>
            <label className="text-xs text-charcoal-muted mb-1 font-medium flex items-center justify-between">
              <span className="flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5" /> Attach Photos (multiple
                supported)
              </span>
              {selectedCount > 0 && (
                <span className="text-rose-primary font-bold">
                  {selectedCount} selected
                </span>
              )}
            </label>
            <input
              name="images"
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => setSelectedCount(e.target.files?.length || 0)}
              className="w-full text-xs text-charcoal-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-rose-primary/10 file:text-rose-primary hover:file:bg-rose-primary/20"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-1/2 py-2.5 bg-cream-100 hover:bg-cream-200 text-charcoal-default font-medium rounded-xl text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-1/2 py-2.5 bg-rose-primary hover:bg-rose-600 text-white font-semibold rounded-xl text-xs disabled:opacity-50"
            >
              {loading ? "Posting..." : "Save Entry"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
