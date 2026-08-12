"use client";

import { useState } from "react";
import { createEntry } from "@/app/actions/entries";
import { Plus, Heart, Smile, Sun, Sparkles } from "lucide-react";

export default function NewEntryModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mood, setMood] = useState("❤️ Loved");

  const moods = ["❤️ Loved", "😊 Happy", "☕ Cozy", "✨ Excited", "😴 Tired"];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    formData.append("mood", mood);

    await createEntry(formData);
    setLoading(false);
    setIsOpen(false);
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

          {/* Mood Selector */}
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
            rows={4}
            placeholder="What made today special?..."
            required
            className="w-full px-4 py-2.5 text-sm border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-primary/50"
          />

          <div className="flex gap-2">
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
