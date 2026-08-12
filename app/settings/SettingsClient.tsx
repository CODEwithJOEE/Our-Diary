"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { Copy, Check, LogOut, Heart, User } from "lucide-react";

export default function SettingsClient({
  user,
  couple,
}: {
  user: any;
  couple: any;
}) {
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();
  const router = useRouter();

  const handleCopyCode = () => {
    if (!couple?.invite_code) return;
    navigator.clipboard.writeText(couple.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="space-y-6">
      {/* User Profile Info */}
      <div className="bg-white p-5 rounded-3xl border border-cream-100 shadow-sm flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-rose-primary/10 text-rose-primary flex items-center justify-center font-bold text-lg">
          <User className="w-6 h-6" />
        </div>
        <div className="overflow-hidden">
          <p className="text-xs text-charcoal-muted uppercase font-semibold">
            Signed in as
          </p>
          <p className="text-sm font-semibold text-charcoal-default truncate">
            {user.email}
          </p>
        </div>
      </div>

      {/* Shared Couple Space Status */}
      {couple && (
        <div className="bg-white p-5 rounded-3xl border border-cream-100 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-rose-primary font-serif font-bold text-base">
            <Heart className="w-5 h-5 fill-rose-primary" />
            <span>Shared Space Status</span>
          </div>

          <div className="bg-cream-50 p-4 rounded-2xl border border-cream-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-charcoal-default">
                Partner Connection
              </p>
              <p className="text-xs text-charcoal-muted">
                {couple.user_2
                  ? "🟢 Connected with partner"
                  : "🟡 Waiting for partner to join"}
              </p>
            </div>
            {!couple.user_2 && (
              <span className="text-[10px] bg-amber-100 text-amber-800 font-semibold px-2 py-1 rounded-full">
                Pending
              </span>
            )}
          </div>

          {/* Invite Code Box */}
          <div className="space-y-1">
            <p className="text-xs text-charcoal-muted font-medium">
              Your Invite Code
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={couple.invite_code}
                className="w-full px-4 py-2 text-sm font-mono font-bold bg-cream-50 border border-cream-200 rounded-xl text-center tracking-widest text-charcoal-default"
              />
              <button
                onClick={handleCopyCode}
                className="px-4 py-2 bg-rose-primary text-white rounded-xl text-xs font-semibold hover:bg-rose-600 transition-all flex items-center gap-1.5 shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" /> Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout Button */}
      <button
        onClick={handleSignOut}
        disabled={loading}
        className="w-full py-3.5 bg-red-50 hover:bg-red-100 text-red-600 font-semibold rounded-2xl border border-red-200 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
      >
        <LogOut className="w-4 h-4" />
        {loading ? "Signing out..." : "Sign Out"}
      </button>
    </div>
  );
}
