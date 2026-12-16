"use client";

import type { Couple } from "@/types/database";
import { errorMessage } from "@/lib/utils";
import { useState } from "react";
import { createInviteCode, joinCouple } from "../actions/couple";

export default function PartnerSetup({
  existingCouple,
  userId,
}: {
  existingCouple: Couple | null;
  userId: string;
}) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleGenerateCode = async () => {
    setLoading(true);
    setError(null);
    try {
      await createInviteCode();
    } catch (err) {
      setError(errorMessage(err, "Failed to generate code"));
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;
    setLoading(true);
    setError(null);

    const res = await joinCouple(code);
    if (res?.error) {
      setError(res.error);
    }
    setLoading(false);
  };

  // ✅ Check if partner already joined
  const isConnected =
    existingCouple?.user_2 !== null && existingCouple?.user_2 !== undefined;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-serif font-bold text-charcoal-default">
          Connect with Your Partner 💕
        </h2>
        <p className="text-charcoal-muted text-xs mt-1">
          Link your accounts to start sharing daily journal entries & memories.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-medium">
          {error}
        </div>
      )}

      {existingCouple ? (
        /* Code generated or already connected */
        <div className="p-6 bg-cream-50 rounded-2xl border border-cream-200 space-y-3">
          {isConnected ? (
            <>
              <p className="text-sm font-semibold text-green-600 flex items-center gap-2">
                <span className="text-xl">🎉</span> You&apos;re connected with your
                partner!
              </p>
              <p className="text-xs text-charcoal-muted">
                Your invite code:{" "}
                <span className="font-mono font-bold">
                  {existingCouple.invite_code}
                </span>
              </p>
            </>
          ) : (
            <>
              <p className="text-xs font-medium text-charcoal-muted">
                Share this code with your partner:
              </p>
              <div className="text-3xl font-mono font-bold tracking-widest text-rose-primary bg-white py-3 px-4 rounded-xl border border-cream-200 shadow-sm inline-block">
                {existingCouple.invite_code}
              </div>
              <p className="text-[11px] text-charcoal-muted">
                Waiting for them to enter this code on their account...
              </p>
            </>
          )}
        </div>
      ) : (
        /* Choice to Create or Enter Code */
        <div className="space-y-6">
          <button
            onClick={handleGenerateCode}
            disabled={loading}
            className="w-full py-3 bg-rose-primary hover:bg-rose-600 text-white font-semibold rounded-2xl shadow-md transition-all text-sm disabled:opacity-50"
          >
            {loading ? "Generating..." : "Get Invite Code for Partner"}
          </button>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink mx-4 text-xs text-charcoal-muted">
              or join with code
            </span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          <form onSubmit={handleJoin} className="space-y-3">
            <input
              type="text"
              placeholder="ENTER 6-CHAR CODE"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={6}
              className="w-full px-4 py-3 text-center tracking-widest font-mono text-sm border border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-rose-primary/50"
            />
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full py-3 bg-cream-100 hover:bg-cream-200 text-charcoal-default font-semibold rounded-2xl transition-all text-sm disabled:opacity-50"
            >
              {loading ? "Linking..." : "Link Accounts"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
