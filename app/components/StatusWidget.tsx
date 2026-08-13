"use client";

import { useState } from "react";
import { updateStatusAction, sendMissYouAction } from "@/app/actions/couple";
import { Heart, Battery, Sparkles, Smile } from "lucide-react";

const MOOD_OPTIONS = [
  "Happy 💕",
  "Loving 💖",
  "Exhausted 😴",
  "Busy 💼",
  "Craving Boba 🧋",
  "Sad 🥺",
  "Miss You 💔",
];

export default function StatusWidget({
  user,
  couple,
}: {
  user: any;
  couple: any;
}) {
  const isUser1 = couple?.user_1 === user.id;
  const myKey = isUser1 ? "user_1" : "user_2";
  const partnerKey = isUser1 ? "user_2" : "user_1";

  // Current User Values
  const myMood = isUser1 ? couple?.user_1_mood : couple?.user_2_mood;
  const myBattery = isUser1
    ? (couple?.user_1_battery ?? 80)
    : (couple?.user_2_battery ?? 80);

  // Partner Values
  const partnerCallsign = isUser1
    ? couple?.user_2_callsign || "Partner"
    : couple?.user_1_callsign || "Partner";
  const partnerMood = isUser1 ? couple?.user_2_mood : couple?.user_1_mood;
  const partnerBattery = isUser1
    ? (couple?.user_2_battery ?? 80)
    : (couple?.user_1_battery ?? 80);

  const [mood, setMood] = useState(myMood || "Happy 💕");
  const [battery, setBattery] = useState(myBattery);
  const [loading, setLoading] = useState(false);
  const [sendingHeart, setSendingHeart] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);

  // Was last "Miss You" sent by partner recently?
  const partnerSentMissYou =
    couple?.last_miss_you_by && couple.last_miss_you_by !== user.id;

  const handleStatusSave = async (newMood: string, newBattery: number) => {
    setMood(newMood);
    setBattery(newBattery);
    try {
      await updateStatusAction(couple.id, myKey, newMood, newBattery);
    } catch (e) {
      console.error(e);
    }
  };

  const handleMissYou = async () => {
    setSendingHeart(true);
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 1500);

    try {
      await sendMissYouAction(couple.id, user.id);
    } catch (e) {
      console.error(e);
    } finally {
      setSendingHeart(false);
    }
  };

  const primaryColor = couple?.primary_color || "#E17055";
  const cardColor = couple?.card_color || "#FFFFFF";
  const textColor = couple?.text_color || "#2D3436";

  return (
    <div className="space-y-4">
      {/* Partner Status Box */}
      <div
        className="p-4 rounded-3xl border border-black/5 shadow-sm space-y-3 relative overflow-hidden"
        style={{ backgroundColor: cardColor, color: textColor }}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold opacity-60 uppercase tracking-wider">
            {partnerCallsign.trim()}&apos;s Status
          </span>
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Battery className="w-4 h-4" style={{ color: primaryColor }} />
            <span>{partnerBattery}% Battery</span>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-base font-serif font-bold">
            {partnerMood || "Feeling good ✨"}
          </p>

          {/* Miss You Interactive Button */}
          <button
            type="button"
            onClick={handleMissYou}
            disabled={sendingHeart}
            className="px-3.5 py-2 rounded-2xl text-white font-semibold text-xs flex items-center gap-1.5 shadow-md active:scale-90 transition-all relative"
            style={{ backgroundColor: primaryColor }}
          >
            <Heart
              className={`w-4 h-4 fill-white ${heartBurst ? "animate-ping" : ""}`}
            />
            <span>I Miss You!</span>

            {/* Heart burst effect */}
            {heartBurst && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-lg animate-bounce">
                💖
              </span>
            )}
          </button>
        </div>

        {partnerSentMissYou && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-medium flex items-center gap-2 animate-pulse">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{partnerCallsign} just sent you a "Miss You" heart! 💖</span>
          </div>
        )}
      </div>

      {/* Your Status Input Controls */}
      <div
        className="p-4 rounded-3xl border border-black/5 shadow-sm space-y-3"
        style={{ backgroundColor: cardColor, color: textColor }}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold opacity-60 uppercase tracking-wider">
            Your Status & Battery
          </span>
          <span className="text-xs font-bold">{battery}%</span>
        </div>

        {/* Battery Slider */}
        <input
          type="range"
          min="0"
          max="100"
          value={battery}
          onChange={(e) => {
            const val = parseInt(e.target.value);
            setBattery(val);
          }}
          onMouseUp={() => handleStatusSave(mood, battery)}
          onTouchEnd={() => handleStatusSave(mood, battery)}
          className="w-full accent-rose-500 cursor-pointer h-1.5 bg-black/10 rounded-lg"
        />

        {/* Mood Selector Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {MOOD_OPTIONS.map((m) => {
            const isSelected = mood === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => handleStatusSave(m, battery)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                  isSelected
                    ? "border-transparent text-white shadow-sm scale-105"
                    : "border-black/10 opacity-70 hover:opacity-100"
                }`}
                style={{
                  backgroundColor: isSelected ? primaryColor : "transparent",
                }}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
