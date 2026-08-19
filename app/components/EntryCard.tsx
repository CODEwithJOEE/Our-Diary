"use client";

import { useState } from "react";
import { useRouter } from "next/navigation"; // ✅ added
import { deleteEntry, updateEntry, addComment } from "@/app/actions/entries";
import { getYouTubeEmbedUrl } from "@/lib/utils";
import {
  Trash2,
  Edit2,
  X,
  Check,
  MessageCircle,
  Send,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function EntryCard({
  entry,
  currentUserId,
  authorCallsign = "Partner 💕",
  couple,
}: {
  entry: any;
  currentUserId: string;
  authorCallsign?: string;
  couple?: any;
}) {
  const router = useRouter(); // ✅ added

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(entry.title);
  const [content, setContent] = useState(entry.content);
  const [youtubeUrl, setYoutubeUrl] = useState(entry.youtube_url || "");
  const [loading, setLoading] = useState(false);

  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [commentLoading, setCommentLoading] = useState(false);

  const isOwner = entry.user_id === currentUserId;
  const embedUrl = getYouTubeEmbedUrl(entry.youtube_url);

  const cardColor = couple?.card_color || "var(--theme-card, #FFFFFF)";
  const textColor = couple?.text_color || "var(--theme-text, #2D3436)";
  const primaryColor = couple?.primary_color || "var(--theme-primary, #E17055)";

  const images: string[] =
    entry.image_urls && entry.image_urls.length > 0
      ? entry.image_urls
      : entry.image_url
        ? [entry.image_url]
        : [];

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this memory?")) return;
    setLoading(true);
    try {
      await deleteEntry(entry.id);
      router.refresh(); // ✅ refresh page after deletion
    } catch (err: any) {
      alert(err.message || "Failed to delete");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateEntry(entry.id, title, content, entry.mood, youtubeUrl);
      setIsEditing(false);
      router.refresh(); // ✅ refresh page after update
    } catch (err: any) {
      alert(err.message || "Failed to update");
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setCommentLoading(true);
    try {
      await addComment(entry.id, newComment);
      setNewComment("");
      router.refresh(); // ✅ refresh to show new comment
    } catch (err: any) {
      alert(err.message || "Failed to comment");
    } finally {
      setCommentLoading(false);
    }
  };

  const getCommenterName = (userId: string) => {
    if (!couple) return "Partner";
    if (userId === couple.user_1) return couple.user_1_callsign || "Babe 💕";
    if (userId === couple.user_2) return couple.user_2_callsign || "Honey 🍯";
    return "Partner";
  };

  return (
    <div
      className="p-5 rounded-3xl border border-black/5 shadow-sm space-y-3 relative group transition-colors"
      style={{ backgroundColor: cardColor, color: textColor }}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2.5 py-1 bg-black/5 rounded-full">
            {entry.mood}
          </span>
          <span className="text-[11px] font-medium opacity-80">
            by <strong style={{ color: primaryColor }}>{authorCallsign}</strong>
          </span>
        </div>

        {isOwner && !isEditing && (
          <div className="flex gap-1">
            <button
              onClick={() => setIsEditing(true)}
              className="p-1.5 opacity-60 hover:opacity-100 hover:bg-black/5 rounded-lg transition-all"
              title="Edit"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleDelete}
              disabled={loading}
              className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:opacity-50"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Edit View */}
      {isEditing ? (
        <form onSubmit={handleUpdate} className="space-y-3 pt-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full px-3 py-1.5 text-sm font-serif font-bold border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            rows={3}
            className="w-full px-3 py-1.5 text-xs border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />
          <input
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="YouTube link"
            className="w-full px-3 py-1.5 text-xs border border-black/10 rounded-xl focus:outline-none bg-transparent"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="p-1.5 bg-black/5 rounded-lg text-xs"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="submit"
              disabled={loading}
              className="p-1.5 text-white rounded-lg text-xs font-semibold"
              style={{ backgroundColor: primaryColor }}
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        </form>
      ) : (
        /* Display View */
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-base">{entry.title}</h3>
          <p className="text-xs opacity-80 leading-relaxed whitespace-pre-line">
            {entry.content}
          </p>

          {/* Photo Collages */}
          {images.length > 0 && (
            <div className="mt-3">
              {images.length === 1 && (
                <img
                  src={images[0]}
                  alt="Memory"
                  onClick={() => setActivePhotoIndex(0)}
                  className="w-full h-52 object-cover rounded-2xl border border-black/10 cursor-pointer hover:opacity-95 transition-opacity"
                />
              )}

              {images.length >= 2 && images.length <= 3 && (
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl overflow-hidden border border-black/10">
                  {images.map((img, idx) => (
                    <img
                      key={idx}
                      src={img}
                      alt="Memory"
                      onClick={() => setActivePhotoIndex(idx)}
                      className="w-full h-36 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                    />
                  ))}
                </div>
              )}

              {images.length >= 4 && (
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl overflow-hidden border border-black/10 relative">
                  {images.slice(0, 3).map((img, idx) => (
                    <img
                      key={idx}
                      src={img}
                      alt="Memory"
                      onClick={() => setActivePhotoIndex(idx)}
                      className="w-full h-28 object-cover cursor-pointer hover:opacity-90 transition-opacity"
                    />
                  ))}
                  <div
                    onClick={() => setActivePhotoIndex(3)}
                    className="relative w-full h-28 cursor-pointer group"
                  >
                    <img
                      src={images[3]}
                      alt="Memory"
                      className="w-full h-28 object-cover"
                    />
                    {images.length > 4 && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-bold text-lg rounded-none transition-bg group-hover:bg-black/70">
                        +{images.length - 3}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* YouTube Player */}
          {embedUrl && (
            <div className="mt-3 aspect-video rounded-2xl overflow-hidden border border-black/10 shadow-sm">
              <iframe
                src={embedUrl}
                title="Memory soundtrack"
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          {/* Card Footer Actions */}
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setShowComments(!showComments)}
              className="text-xs opacity-70 flex items-center gap-1 font-medium transition-colors"
              style={{ color: showComments ? primaryColor : undefined }}
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {entry.comments?.length || 0} Comments
            </button>

            <span
              className="text-[10px] opacity-60 font-mono"
              suppressHydrationWarning
            >
              {new Date(entry.created_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC", // ✅ FIXED: Matches server rendering
              })}
            </span>
          </div>

          {/* Comments Box */}
          {showComments && (
            <div className="pt-2 border-t border-black/5 space-y-3">
              {entry.comments && entry.comments.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {entry.comments.map((c: any) => (
                    <div
                      key={c.id}
                      className="bg-black/5 p-2.5 rounded-xl text-xs space-y-0.5"
                    >
                      <div
                        className="flex justify-between font-semibold"
                        style={{ color: primaryColor }}
                      >
                        <span>{getCommenterName(c.user_id)}</span>
                        <span className="text-[9px] opacity-60 font-mono font-normal">
                          {new Date(c.created_at).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="leading-snug">{c.content}</p>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddComment} className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Leave a sweet comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-black/10 rounded-xl focus:outline-none bg-transparent"
                />
                <button
                  type="submit"
                  disabled={commentLoading}
                  className="p-1.5 text-white rounded-xl transition-colors shrink-0 disabled:opacity-50"
                  style={{ backgroundColor: primaryColor }}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* LIGHTBOX MODAL */}
      {activePhotoIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-sm">
          <button
            onClick={() => setActivePhotoIndex(null)}
            className="absolute top-4 right-4 text-white p-2 bg-white/20 rounded-full hover:bg-white/40"
          >
            <X className="w-6 h-6" />
          </button>

          {images.length > 1 && (
            <button
              onClick={() =>
                setActivePhotoIndex((prev) =>
                  prev! > 0 ? prev! - 1 : images.length - 1,
                )
              }
              className="absolute left-4 text-white p-2 bg-white/20 rounded-full hover:bg-white/40"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          <img
            src={images[activePhotoIndex]}
            alt="Full Memory"
            className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
          />

          {images.length > 1 && (
            <button
              onClick={() =>
                setActivePhotoIndex((prev) =>
                  prev! < images.length - 1 ? prev! + 1 : 0,
                )
              }
              className="absolute right-4 text-white p-2 bg-white/20 rounded-full hover:bg-white/40"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}

          <div className="absolute bottom-4 text-white text-xs font-mono bg-black/50 px-3 py-1 rounded-full">
            {activePhotoIndex + 1} / {images.length}
          </div>
        </div>
      )}
    </div>
  );
}
