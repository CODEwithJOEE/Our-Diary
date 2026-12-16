"use client";

import type { AppUser, Couple } from "@/types/database";
import { themeFromCouple } from "@/lib/theme";
import { Sparkles } from "lucide-react";

export default function MilestoneCountdown({
  couple,
  user,
}: {
  couple: Couple;
  user: AppUser;
}) {
  if (!couple) return null;

  const isUser1 = couple.user_1 === user.id;
  const partnerCallsign = isUser1
    ? couple.user_2_callsign || "Partner"
    : couple.user_1_callsign || "Partner";

  const myBirthdayStr = isUser1
    ? couple.user_1_birthday
    : couple.user_2_birthday;
  const partnerBirthdayStr = isUser1
    ? couple.user_2_birthday
    : couple.user_1_birthday;
  const startDateStr = couple.start_date;

  // Helper to calculate days remaining until next occurrence (UTC)
  const getDaysUntil = (dateString: string | null | undefined) => {
    if (!dateString) return null;

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0); // UTC midnight

    // Parse date as UTC (YYYY-MM-DD)
    const target = new Date(dateString + "T00:00:00Z");
    const nextEvent = new Date(
      today.getUTCFullYear(),
      target.getUTCMonth(),
      target.getUTCDate(),
    );
    // If date has passed this year, move to next year
    if (nextEvent.getTime() < today.getTime()) {
      nextEvent.setUTCFullYear(today.getUTCFullYear() + 1);
    }

    const diff = nextEvent.getTime() - today.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const daysToAnniversary = getDaysUntil(startDateStr);
  const daysToMyBirthday = getDaysUntil(myBirthdayStr);
  const daysToPartnerBirthday = getDaysUntil(partnerBirthdayStr);

  // Collect all valid upcoming milestones
  const milestones = [];

  if (daysToAnniversary !== null) {
    milestones.push({
      label: "Next Anniversary",
      days: daysToAnniversary,
      emoji: "💖",
    });
  }

  if (daysToPartnerBirthday !== null) {
    milestones.push({
      label: `${partnerCallsign.trim()}'s Birthday`,
      days: daysToPartnerBirthday,
      emoji: "🎂",
    });
  }

  if (daysToMyBirthday !== null) {
    milestones.push({
      label: "Your Birthday",
      days: daysToMyBirthday,
      emoji: "🎉",
    });
  }

  // Sort by closest milestone
  milestones.sort((a, b) => a.days - b.days);

  if (milestones.length === 0) return null;

  const {
    primary: primaryColor,
    card: cardColor,
    text: textColor,
  } = themeFromCouple(couple);

  const closest = milestones[0];

  return (
    <div
      suppressHydrationWarning
      className="p-4 rounded-3xl border border-black/5 shadow-sm space-y-3 transition-colors"
      style={{ backgroundColor: cardColor, color: textColor }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold opacity-60 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" style={{ color: primaryColor }} />
          Upcoming Milestone
        </span>
        <span className="text-xs font-bold text-rose-500 animate-pulse">
          {closest.days === 0 ? "Today! 🎉" : `${closest.days} Days Left`}
        </span>
      </div>

      {/* Primary Highlight Card */}
      <div className="p-3.5 rounded-2xl bg-black/5 border border-black/5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0 shadow-sm"
            style={{
              backgroundColor: `${primaryColor}15`,
              color: primaryColor,
            }}
          >
            {closest.emoji}
          </div>
          <div>
            <p className="text-sm font-serif font-bold">{closest.label}</p>
            <p className="text-xs opacity-60 font-medium">
              {closest.days === 0
                ? "Happy celebration day!"
                : closest.days === 1
                  ? "Tomorrow!"
                  : `Countdown active`}
            </p>
          </div>
        </div>

        <div className="text-right">
          <span
            className="text-2xl font-serif font-black"
            style={{ color: primaryColor }}
          >
            {closest.days}
          </span>
          <span className="text-[10px] block opacity-60 font-bold uppercase">
            Days
          </span>
        </div>
      </div>

      {/* List of other milestones */}
      {milestones.length > 1 && (
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-black/5">
          {milestones.slice(1).map((m, idx) => (
            <div
              key={idx}
              className="px-3 py-2 rounded-xl bg-black/[0.02] border border-black/5 flex items-center justify-between text-xs"
            >
              <span className="truncate opacity-80 font-medium font-serif">
                {m.emoji} {m.label}
              </span>
              <span className="font-bold opacity-70 shrink-0 ml-1">
                {m.days}d
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
