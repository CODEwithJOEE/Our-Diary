"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight, Download, Loader2 } from "lucide-react";

export interface LightboxPhoto {
  url: string;
  title?: string;
  date?: string;
}

function fileNameFor(photo: LightboxPhoto, index: number) {
  const extMatch = photo.url.split("?")[0].match(/\.(png|jpe?g|webp|heic)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
  const base = (photo.title || "memory")
    .replace(/[^\p{L}\p{N} _-]/gu, "")
    .trim()
    .slice(0, 40)
    .replace(/\s+/g, "-");
  return `${base || "memory"}-${index + 1}.${ext}`;
}

export default function ImageLightbox({
  photos,
  index,
  onClose,
  onIndexChange,
}: {
  photos: LightboxPhoto[];
  index: number;
  onClose: () => void;
  onIndexChange: (next: number) => void;
}) {
  const [downloading, setDownloading] = useState(false);
  const [imgLoading, setImgLoading] = useState(true);
  const touchStartX = useRef<number | null>(null);

  const total = photos.length;
  const photo = photos[index];

  const go = useCallback(
    (dir: 1 | -1) => {
      if (total < 2) return;
      setImgLoading(true);
      onIndexChange((index + dir + total) % total);
    },
    [index, total, onIndexChange],
  );

  // Keyboard: Esc closes, arrows navigate. Also stop the page behind from scrolling.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [go, onClose]);

  // Preload the neighbours so next/prev feels instant.
  useEffect(() => {
    if (total < 2) return;
    [(index + 1) % total, (index - 1 + total) % total].forEach((i) => {
      const img = new Image();
      img.src = photos[i].url;
    });
  }, [index, total, photos]);

  const handleDownload = async () => {
    if (!photo || downloading) return;
    setDownloading(true);
    try {
      // A plain <a download> is ignored for cross-origin URLs (Supabase
      // Storage), so fetch the file and save it as a blob.
      const res = await fetch(photo.url);
      if (!res.ok) throw new Error("download failed");
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = fileNameFor(photo, index);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch {
      // Fallback: open the original in a new tab so it can be saved manually.
      window.open(photo.url, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo preview"
      className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* Top bar */}
      <div
        className="absolute top-0 inset-x-0 flex items-center justify-between p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="text-white/80 text-xs font-mono bg-black/50 px-3 py-1 rounded-full">
          {index + 1} / {total}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            aria-label="Download photo"
            className="text-white p-2 bg-white/20 rounded-full hover:bg-white/40 disabled:opacity-60"
          >
            {downloading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Download className="w-5 h-5" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="text-white p-2 bg-white/20 rounded-full hover:bg-white/40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {total > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            go(-1);
          }}
          aria-label="Previous photo"
          className="absolute left-3 text-white p-2 bg-white/20 rounded-full hover:bg-white/40"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      <div
        className="relative max-w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {imgLoading && (
          <Loader2 className="absolute inset-0 m-auto w-8 h-8 text-white/70 animate-spin" />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.url}
          src={photo.url}
          alt={photo.title || "Memory"}
          onLoad={() => setImgLoading(false)}
          onError={() => setImgLoading(false)}
          className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
        />
        {(photo.title || photo.date) && (
          <p className="mt-3 text-center text-white/80 text-xs">
            {photo.title}
            {photo.title && photo.date ? " · " : ""}
            {photo.date}
          </p>
        )}
      </div>

      {total > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            go(1);
          }}
          aria-label="Next photo"
          className="absolute right-3 text-white p-2 bg-white/20 rounded-full hover:bg-white/40"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}
