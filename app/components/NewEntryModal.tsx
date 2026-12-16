"use client";

import type { Couple } from "@/types/database";
import { errorMessage } from "@/lib/utils";
import { themeFromCouple } from "@/lib/theme";
import { useState } from "react";
import { useRouter } from "next/navigation"; // ✅ added
import { createEntry } from "@/app/actions/entries";
import { createClient } from "@/lib/supabase/client";
import { IMAGE_EXTENSIONS } from "@/lib/validation";
import { Plus, Music, Image as ImageIcon } from "lucide-react";

export default function NewEntryModal({ couple }: { couple?: Couple | null }) {
  const router = useRouter(); // ✅ added
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mood, setMood] = useState("❤️ Loved");
  const [files, setFiles] = useState<File[]>([]);
  const supabase = createClient();

  const {
    primary: primaryColor,
    card: cardColor,
    text: textColor,
  } = themeFromCouple(couple);

  const moods = ["❤️ Loved", "😊 Happy", "☕ Cozy", "✨ Excited", "😴 Tired"];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const title = formData.get("title") as string;
    const content = formData.get("content") as string;
    const youtubeUrl = formData.get("youtube_url") as string;

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // ✅ File validation
      const allowedTypes = [
        "image/png",
        "image/jpeg",
        "image/jpg",
        "image/webp",
        "image/heic",
      ];
      const maxSize = 10 * 1024 * 1024; // 10MB
      const validFiles = files.filter((file) => {
        if (!allowedTypes.includes(file.type)) {
          alert(`"${file.name}" is not a supported image type.`);
          return false;
        }
        if (file.size > maxSize) {
          alert(`"${file.name}" exceeds 10MB limit.`);
          return false;
        }
        return true;
      });

      if (validFiles.length !== files.length) {
        setFiles(validFiles);
        setLoading(false);
        return;
      }

      // ✅ Parallel uploads using Promise.all
      const uploadedUrls = await Promise.all(
        validFiles.map(async (file, index) => {
          const fileExt = IMAGE_EXTENSIONS[file.type] || "jpg";
          const filePath = `${user.id}/${Date.now()}_${index}.${fileExt}`;
          const { error: uploadError } = await supabase.storage
            .from("memories")
            .upload(filePath, file);
          if (uploadError) throw uploadError;
          const { data: publicUrlData } = supabase.storage
            .from("memories")
            .getPublicUrl(filePath);
          return publicUrlData.publicUrl;
        }),
      );

      await createEntry({
        title,
        content,
        mood,
        youtubeUrl,
        imageUrls: uploadedUrls,
      });

      setIsOpen(false);
      setFiles([]);
      router.refresh(); // ✅ refresh page after creation
    } catch (err) {
      alert(errorMessage(err, "Failed to create entry"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="w-full py-4 text-white font-semibold rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-95"
          style={{ backgroundColor: primaryColor }}
        >
          <Plus className="w-5 h-5" /> Write New Journal Entry
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="p-6 rounded-3xl border border-black/5 shadow-xl space-y-4"
          style={{ backgroundColor: cardColor, color: textColor }}
        >
          <h3 className="font-serif font-bold text-lg">New Memory ✍️</h3>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {moods.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMood(m)}
                className="text-xs px-3 py-1.5 rounded-full border transition-all whitespace-nowrap"
                style={{
                  backgroundColor:
                    mood === m ? primaryColor : "rgba(0,0,0,0.05)",
                  color: mood === m ? "#ffffff" : textColor,
                  borderColor: mood === m ? primaryColor : "transparent",
                }}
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
            className="w-full px-4 py-2.5 text-sm border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />

          <textarea
            name="content"
            rows={3}
            placeholder="What made today special?..."
            required
            className="w-full px-4 py-2.5 text-sm border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />

          <div className="relative">
            <Music className="w-4 h-4 absolute left-3.5 top-3 opacity-60" />
            <input
              name="youtube_url"
              type="url"
              placeholder="YouTube Song Link (optional) 🎵"
              className="w-full pl-10 pr-4 py-2.5 text-xs border border-black/10 rounded-xl focus:outline-none bg-transparent"
            />
          </div>

          <div>
            <label className="text-xs opacity-80 mb-1 font-medium flex items-center justify-between">
              <span className="flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5" /> Attach Photos (multiple
                supported)
              </span>
              {files.length > 0 && (
                <span className="font-bold" style={{ color: primaryColor }}>
                  {files.length} selected
                </span>
              )}
            </label>
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="w-full text-xs opacity-80 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-black/5"
            />
          </div>

          <div className="flex gap-2 pt-2">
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
              {loading ? "Posting..." : "Save Entry"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
