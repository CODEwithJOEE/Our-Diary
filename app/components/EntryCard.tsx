"use client";

import { useState } from "react";
import { deleteEntry, updateEntry } from "@/app/actions/entries";
import { getYouTubeEmbedUrl } from "@/lib/utils";
import { Trash2, Edit2, X, Check } from "lucide-react";

export default function EntryCard({
  entry,
  currentUserId,
}: {
  entry: any;
  currentUserId: string;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(entry.title);
  const [content, setContent] = useState(entry.content);
  const [youtubeUrl, setYoutubeUrl] = useState(entry.youtube_url || "");
  const [loading, setLoading] = useState(false);

  const isOwner = entry.user_id === currentUserId;
  const embedUrl = getYouTubeEmbedUrl(entry.youtube_url);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this memory?")) return;
    setLoading(true);
    try {
      await deleteEntry(entry.id);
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
    } catch (err: any) {
      alert(err.message || "Failed to update");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-5 rounded-3xl border border-cream-100 shadow-sm space-y-3 relative group">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold px-2.5 py-1 bg-cream-100 text-charcoal-default rounded-full">
          {entry.mood}
        </span>

        {/* Action Controls */}
        {isOwner && !isEditing && (
          <div className="flex gap-1">
            <button
              onClick={() => setIsEditing(true)}
              className="p-1.5 text-charcoal-muted hover:text-charcoal-default hover:bg-cream-100 rounded-lg transition-all"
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
            className="w-full px-3 py-1.5 text-sm font-serif font-bold border border-cream-200 rounded-xl focus:outline-none"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            rows={3}
            className="w-full px-3 py-1.5 text-xs border border-cream-200 rounded-xl focus:outline-none"
          />
          <input
            type="url"
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
            placeholder="YouTube link"
            className="w-full px-3 py-1.5 text-xs border border-cream-200 rounded-xl focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="p-1.5 bg-cream-100 hover:bg-cream-200 text-charcoal-default rounded-lg text-xs"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="submit"
              disabled={loading}
              className="p-1.5 bg-rose-primary text-white rounded-lg text-xs font-semibold hover:bg-rose-600"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        </form>
      ) : (
        /* Display View */
        <div className="space-y-2">
          <h3 className="font-serif font-bold text-base text-charcoal-default">
            {entry.title}
          </h3>
          <p className="text-xs text-charcoal-muted leading-relaxed whitespace-pre-line">
            {entry.content}
          </p>

          {/* Photo Display */}
          {entry.image_url && (
            <img
              src={entry.image_url}
              alt={entry.title}
              className="w-full h-48 object-cover rounded-2xl border border-cream-200 mt-2"
            />
          )}

          {/* Embedded YouTube Player */}
          {embedUrl && (
            <div className="mt-3 aspect-video rounded-2xl overflow-hidden border border-cream-200 shadow-sm">
              <iframe
                src={embedUrl}
                title="Memory soundtrack"
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}

          <p className="text-[10px] text-charcoal-muted text-right pt-1 font-mono">
            {new Date(entry.created_at).toLocaleDateString()}
          </p>
        </div>
      )}
    </div>
  );
}
