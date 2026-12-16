"use client";

import type { AppUser, Couple, Entry } from "@/types/database";
import { errorMessage } from "@/lib/utils";
import { themeFromCouple } from "@/lib/theme";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  updateCoupleSettings,
  updateCoupleDatesAction,
} from "@/app/actions/couple";
import {
  Copy,
  Check,
  LogOut,
  Heart,
  User,
  Palette,
  Tag,
  RotateCcw,
  Calendar,
} from "lucide-react";
import { ExportPDF } from "@/app/components/ExportPDF";

// Preset Palettes
const PALETTES = [
  {
    name: "Original Cream (Default)",
    colors: {
      bgColor: "#FAF7F2",
      cardColor: "#FFFFFF",
      primaryColor: "#E17055",
      textColor: "#2D3436",
    },
  },
  {
    name: "Dark Teal / Emerald",
    colors: {
      bgColor: "#08292E",
      cardColor: "#0E4047",
      primaryColor: "#00E6A5",
      textColor: "#E2F1F1",
    },
  },
  {
    name: "Midnight Dark",
    colors: {
      bgColor: "#121218",
      cardColor: "#1E1E28",
      primaryColor: "#FF7675",
      textColor: "#F1F2F6",
    },
  },
];

export default function SettingsClient({
  user,
  couple,
  entries = [],
}: {
  user: AppUser;
  couple: Couple;
  entries?: Entry[];
}) {
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const userKey = couple?.user_1 === user.id ? "user_1" : "user_2";
  const currentCallsign =
    userKey === "user_1" ? couple?.user_1_callsign : couple?.user_2_callsign;

  const [callsign, setCallsign] = useState(currentCallsign || "Babe 💕");
  const [startDate, setStartDate] = useState(couple?.start_date || "");
  const [birthday, setBirthday] = useState(
    userKey === "user_1"
      ? couple?.user_1_birthday || ""
      : couple?.user_2_birthday || "",
  );

  // Custom Color Pickers State
  const initialTheme = themeFromCouple(couple);
  const [bgColor, setBgColor] = useState(initialTheme.bg);
  const [cardColor, setCardColor] = useState(initialTheme.card);
  const [primaryColor, setPrimaryColor] = useState(initialTheme.primary);
  const [textColor, setTextColor] = useState(initialTheme.text);

  const supabase = createClient();
  const router = useRouter();

  const handleCopyCode = () => {
    if (!couple?.invite_code) return;
    navigator.clipboard.writeText(couple.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleApplyPalette = (colors: {
    bgColor: string;
    cardColor: string;
    primaryColor: string;
    textColor: string;
  }) => {
    setBgColor(colors.bgColor);
    setCardColor(colors.cardColor);
    setPrimaryColor(colors.primaryColor);
    setTextColor(colors.textColor);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couple) return;
    setLoading(true);
    try {
      await updateCoupleSettings(couple.id, callsign, {
        bgColor,
        cardColor,
        primaryColor,
        textColor,
      });

      await updateCoupleDatesAction(couple.id, {
        startDate,
        birthday,
      });

      alert("Settings saved successfully!");
      router.refresh();
    } catch (err) {
      alert(errorMessage(err, "Failed to save settings"));
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    // 1. Outer Container: Siyang nagpapakita ng instant dynamic background color sa BUONG screen
    <div
      className="min-h-screen pb-24 transition-colors duration-300"
      style={{ backgroundColor: bgColor }}
    >
      {/* 2. Sticky Header */}
      <header
        className="border-b border-black/10 px-6 py-4 sticky top-0 z-40 shadow-sm flex items-center justify-between transition-colors duration-300"
        style={{ backgroundColor: cardColor, color: textColor }}
      >
        <h1 className="text-xl font-serif font-bold">Settings ⚙️</h1>
      </header>

      {/* 3. Main Wrapper: DITO IBINALIK ANG `max-w-md mx-auto p-6` para maging centered at maganda ang sukat! */}
      <main className="max-w-md mx-auto p-6 space-y-6">
        {/* Profile Info */}
        <div
          className="p-5 rounded-3xl border border-black/5 shadow-sm flex items-center gap-4 transition-colors duration-300"
          style={{ backgroundColor: cardColor, color: textColor }}
        >
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-lg"
            style={{
              backgroundColor: `${primaryColor}20`,
              color: primaryColor,
            }}
          >
            <User className="w-6 h-6" />
          </div>
          <div className="overflow-hidden">
            <p className="text-xs uppercase font-semibold opacity-60">
              Signed in as
            </p>
            <p className="text-sm font-semibold truncate">{user.email}</p>
          </div>
        </div>

        {/* Customization Form */}
        {couple && (
          <form
            onSubmit={handleSaveSettings}
            className="p-5 rounded-3xl border border-black/5 shadow-sm space-y-5 transition-colors duration-300"
            style={{ backgroundColor: cardColor, color: textColor }}
          >
            <div
              className="flex items-center gap-2 font-serif font-bold text-base"
              style={{ color: primaryColor }}
            >
              <Tag className="w-5 h-5" />
              <span>Customize Space & Profile</span>
            </div>

            {/* Call Sign Input */}
            <div className="space-y-1">
              <label className="text-xs font-semibold">
                Your Call Sign / Nickname
              </label>
              <input
                type="text"
                value={callsign}
                onChange={(e) => setCallsign(e.target.value)}
                placeholder="e.g. Babe 💕, Honey 🍯"
                required
                className="w-full px-4 py-2 text-xs border border-black/10 rounded-xl focus:outline-none bg-transparent"
              />
            </div>

            {/* Important Dates */}
            <div className="space-y-3 pt-3 border-t border-black/10">
              <label className="text-xs font-semibold flex items-center gap-1.5">
                <Calendar className="w-4 h-4" style={{ color: primaryColor }} />
                <span>Important Dates</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] opacity-70 font-medium">
                    Relationship Start Date
                  </span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-black/10 rounded-xl bg-transparent focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] opacity-70 font-medium">
                    Your Birthday
                  </span>
                  <input
                    type="date"
                    value={birthday}
                    onChange={(e) => setBirthday(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-black/10 rounded-xl bg-transparent focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Color Palette Presets */}
            <div className="space-y-2 pt-2 border-t border-black/10">
              <label className="text-xs font-semibold flex items-center gap-1">
                <Palette className="w-4 h-4" style={{ color: primaryColor }} />
                Preset Palettes
              </label>

              <div className="grid grid-cols-1 gap-2">
                {PALETTES.map((p) => {
                  const isSelected =
                    bgColor === p.colors.bgColor &&
                    cardColor === p.colors.cardColor &&
                    primaryColor === p.colors.primaryColor &&
                    textColor === p.colors.textColor;

                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => handleApplyPalette(p.colors)}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                        isSelected
                          ? "ring-2 border-transparent"
                          : "border-black/10 hover:opacity-100 opacity-80"
                      }`}
                      style={{
                        backgroundColor: p.colors.bgColor,
                        color: p.colors.textColor,
                        borderColor: isSelected ? primaryColor : undefined,
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex -space-x-1">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: p.colors.bgColor }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: p.colors.cardColor }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: p.colors.primaryColor }}
                          />
                        </div>
                        <span className="text-xs font-medium">{p.name}</span>
                      </div>

                      {isSelected ? (
                        <Check
                          className="w-4 h-4"
                          style={{ color: p.colors.primaryColor }}
                        />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5 opacity-40" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fine-Tune Custom Colors */}
            <div className="space-y-3 pt-2">
              <label className="text-xs font-semibold block">
                Fine-Tune Custom Colors
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-black/10">
                  <span className="text-xs font-medium">Page Background</span>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent"
                  />
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl border border-black/10">
                  <span className="text-xs font-medium">Card Surface</span>
                  <input
                    type="color"
                    value={cardColor}
                    onChange={(e) => setCardColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent"
                  />
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl border border-black/10">
                  <span className="text-xs font-medium">Primary Accent</span>
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent"
                  />
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl border border-black/10">
                  <span className="text-xs font-medium">Text Color</span>
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer border-none bg-transparent"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-95"
              style={{ backgroundColor: primaryColor }}
            >
              {loading ? "Saving..." : "Save Customization"}
            </button>
          </form>
        )}
        <div className="space-y-3 pt-3 border-t border-black/10">
          <label className="text-xs font-semibold">📄 Export Your Diary</label>
          <ExportPDF entries={entries} couple={couple} user={user} />
        </div>
        {/* Shared Space Status */}
        {couple && (
          <div
            className="p-5 rounded-3xl border border-black/5 shadow-sm space-y-4 transition-colors duration-300"
            style={{ backgroundColor: cardColor, color: textColor }}
          >
            <div
              className="flex items-center gap-2 font-serif font-bold text-base"
              style={{ color: primaryColor }}
            >
              <Heart className="w-5 h-5" style={{ fill: primaryColor }} />
              <span>Shared Space Status</span>
            </div>

            <div className="p-4 rounded-2xl border border-black/10 flex items-center justify-between bg-black/5">
              <div>
                <p className="text-xs font-semibold">Partner Connection</p>
                <p className="text-xs opacity-70">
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

            <div className="space-y-1">
              <p className="text-xs opacity-70 font-medium">Your Invite Code</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={couple.invite_code}
                  className="w-full px-4 py-2 text-sm font-mono font-bold bg-black/5 border border-black/10 rounded-xl text-center tracking-widest"
                />
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="px-4 py-2 text-white rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 shrink-0"
                  style={{ backgroundColor: primaryColor }}
                >
                  {copied ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={loading}
          className="w-full py-3.5 bg-red-50 hover:bg-red-100 text-red-600 font-semibold rounded-2xl border border-red-200 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
        >
          <LogOut className="w-4 h-4" />
          {loading ? "Signing out..." : "Sign Out"}
        </button>
      </main>
    </div>
  );
}
