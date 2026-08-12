"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Camera } from "lucide-react";

export default function MemoryUploader() {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const supabase = createClient();
  const router = useRouter();

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title) return;
    setLoading(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Get user's couple ID
      const { data: couple } = await supabase
        .from("couples")
        .select("id")
        .or(`user_1.eq.${user.id},user_2.eq.${user.id}`)
        .single();

      if (!couple) return;

      // Sanitize extension and type
      const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpeg";
      const fileName = `${couple.id}/${Date.now()}.${fileExt}`;

      // Determine Content-Type (handles heic, png, jpg)
      const contentType =
        file.type || (fileExt === "heic" ? "image/heic" : "image/jpeg");

      // 1. Upload File to Supabase Storage Bucket with explicit contentType
      const { error: uploadError } = await supabase.storage
        .from("memories")
        .upload(fileName, file, {
          contentType,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // 2. Get Public URL
      const {
        data: { publicUrl },
      } = supabase.storage.from("memories").getPublicUrl(fileName);

      // 3. Save entry to Database
      const { error: dbError } = await supabase.from("entries").insert({
        couple_id: couple.id,
        user_id: user.id,
        title,
        content: "Uploaded a photo memory 📸",
        mood: "📸 Memory",
        image_url: publicUrl,
      });

      if (dbError) throw dbError;

      setTitle("");
      setFile(null);
      setIsOpen(false);
      router.refresh();
    } catch (error: any) {
      alert(error.message || "Error uploading photo");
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
          <Camera className="w-4 h-4" /> Upload Photo Memory
        </button>
      ) : (
        <form
          onSubmit={handleUpload}
          className="bg-white p-5 rounded-3xl border border-cream-100 shadow-xl space-y-4"
        >
          <h3 className="font-serif font-bold text-base text-charcoal-default">
            New Photo Memory 📸
          </h3>

          <input
            type="text"
            placeholder="Memory Caption (e.g., Sunset at the beach)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-4 py-2.5 text-sm border border-cream-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-primary/50"
          />

          <input
            type="file"
            accept="image/png, image/jpeg, image/jpg, image/webp"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            required
            className="w-full text-xs text-charcoal-muted file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-cream-100 file:text-charcoal-default hover:file:bg-cream-200"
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
              {loading ? "Uploading..." : "Save Photo"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
