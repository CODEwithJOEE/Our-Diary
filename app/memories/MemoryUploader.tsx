"use client";

import type { Couple } from "@/types/database";
import { errorMessage } from "@/lib/utils";
import { themeFromCouple } from "@/lib/theme";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { IMAGE_EXTENSIONS } from "@/lib/validation";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";

export default function MemoryUploader({ couple }: { couple?: Couple | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [title, setTitle] = useState("");
  const supabase = createClient();
  const router = useRouter();

  const {
    primary: primaryColor,
    card: cardColor,
    text: textColor,
  } = themeFromCouple(couple);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0 || !title) return;
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      // ✅ File validation
      const allowedTypes = [
        "image/png",
        "image/jpeg",
        "image/jpg",
        "image/webp",
        "image/heic",
      ];
      const maxSize = 10 * 1024 * 1024;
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

      const { data: coupleData } = await supabase
        .from("couples")
        .select("id")
        .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
        .single();

      if (!coupleData) throw new Error("Couple space not found");

      // ✅ Parallel uploads
      const uploadPromises = validFiles.map(async (file, index) => {
        const fileExt = IMAGE_EXTENSIONS[file.type] || "jpg";
        const fileName = `${coupleData.id}/${Date.now()}-${index}.${fileExt}`;
        const contentType =
          file.type || (fileExt === "heic" ? "image/heic" : "image/jpeg");

        const { error: uploadError } = await supabase.storage
          .from("memories")
          .upload(fileName, file, { contentType, upsert: false });

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("memories").getPublicUrl(fileName);

        return publicUrl;
      });

      const publicUrls = await Promise.all(uploadPromises);

      const { error: dbError } = await supabase.from("entries").insert({
        couple_id: coupleData.id,
        user_id: user.id,
        title,
        content: "Uploaded photo memory 📸",
        mood: "📸 Memory",
        image_url: publicUrls[0],
        image_urls: publicUrls,
      });

      if (dbError) {
        console.error("Database insert error:", dbError);
        throw new Error(dbError.message);
      }

      setTitle("");
      setFiles([]);
      setIsOpen(false);
      router.refresh(); // ✅ refresh
    } catch (error) {
      alert(errorMessage(error, "Error uploading photos"));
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
          <Camera className="w-4 h-4" /> Upload Photo Memory
        </button>
      ) : (
        <form
          onSubmit={handleUpload}
          className="p-5 rounded-3xl border border-black/5 shadow-xl space-y-4 transition-colors"
          style={{ backgroundColor: cardColor, color: textColor }}
        >
          <h3 className="font-serif font-bold text-base">
            New Photo Memory 📸
          </h3>

          <input
            type="text"
            placeholder="Memory Caption (e.g., Beach Trip 2026)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-4 py-2.5 text-sm border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />

          <input
            type="file"
            multiple
            accept="image/png, image/jpeg, image/jpg, image/webp"
            onChange={(e) => {
              if (e.target.files) {
                setFiles(Array.from(e.target.files));
              }
            }}
            required
            className="w-full text-xs opacity-80 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-black/5"
          />

          {files.length > 0 && (
            <p className="text-xs font-semibold text-rose-500">
              {files.length} photo{files.length > 1 ? "s" : ""} selected
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setFiles([]);
              }}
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
              {loading
                ? `Uploading ${files.length}...`
                : `Save ${files.length > 1 ? `${files.length} Photos` : "Photo"}`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
