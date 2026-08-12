"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { CalendarPlus } from "lucide-react";

export default function EventForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [category, setCategory] = useState("Date Night");
  const supabase = createClient();
  const router = useRouter();

  const categories = ["Date Night", "Anniversary", "Birthday", "Trip ✈️"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !eventDate) return;
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: couple } = await supabase
        .from("couples")
        .select("id")
        .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
        .single();

      if (!couple) return;

      const { error } = await supabase.from("events").insert({
        couple_id: couple.id,
        user_id: user.id,
        title,
        event_date: eventDate,
        category,
      });

      if (error) throw error;

      setTitle("");
      setEventDate("");
      setIsOpen(false);
      router.refresh();
    } catch (error: any) {
      alert(error.message || "Error creating event");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full py-3.5 bg-rose-primary hover:bg-rose-600 text-white font-semibold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 text-sm"
        >
          <CalendarPlus className="w-4 h-4" /> Add Special Date
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white p-5 rounded-3xl border border-cream-100 shadow-xl space-y-4"
        >
          <h3 className="font-serif font-bold text-base text-charcoal-default">
            Add Date / Event 📅
          </h3>

          {/* Category Selector */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-all whitespace-nowrap ${
                  category === cat
                    ? "bg-rose-primary text-white border-rose-primary font-medium"
                    : "bg-cream-50 text-charcoal-muted border-cream-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Event Title (e.g., Anniversary Dinner)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-4 py-2.5 text-sm border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-primary/50"
          />

          <input
            type="date"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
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
              {loading ? "Saving..." : "Save Date"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
