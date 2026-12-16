"use client";

import type { AppUser, Couple } from "@/types/database";
import { themeFromCouple } from "@/lib/theme";
import { useState, useEffect } from "react";
import { Heart, Sparkles } from "lucide-react";

type YMD = { years: number; months: number; days: number };

// Calendar-based na pagkuwenta (hindi 365/30 assumption)
function getYMD(startStr: string, now: Date): YMD {
  const [sy, sm, sd] = startStr.split("-").map(Number);

  let years = now.getFullYear() - sy;
  let months = now.getMonth() + 1 - sm;
  let days = now.getDate() - sd;

  if (days < 0) {
    // humiram ng araw mula sa nakaraang buwan
    const daysInPrevMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      0,
    ).getDate();
    days += daysInPrevMonth;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }
  return { years, months, days };
}

export default function DaysTogetherCard({
  couple,
  user,
}: {
  couple: Couple;
  user: AppUser;
}) {
  const [totalDays, setTotalDays] = useState<number | null>(null);
  const [ymd, setYmd] = useState<YMD | null>(null);

  useEffect(() => {
    if (!couple?.start_date) return;
    const start = new Date(couple.start_date + "T00:00:00Z");
    const now = new Date();
    setTotalDays(
      Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
    );
    setYmd(getYMD(couple.start_date, now));
  }, [couple?.start_date]);

  if (!couple?.start_date) return null;

  const {
    primary: primaryColor,
    card: cardColor,
    text: textColor,
  } = themeFromCouple(couple);
  const start = new Date(couple.start_date + "T00:00:00Z");

  return (
    <div
      className="p-5 rounded-3xl border border-black/5 shadow-sm text-center space-y-3 transition-colors relative overflow-hidden"
      style={{ backgroundColor: cardColor, color: textColor }}
    >
      <div className="flex items-center justify-center gap-1.5 text-xs font-semibold opacity-70 uppercase tracking-widest">
        <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 animate-pulse" />
        <span>Together For</span>
      </div>

      {/* Big Counter */}
      <div>
        <h1
          className="text-4xl font-serif font-black tracking-tight"
          style={{ color: primaryColor }}
        >
          {totalDays === null ? (
            <span className="inline-block w-16 h-9 bg-black/5 rounded-lg animate-pulse align-middle" />
          ) : (
            <>
              {totalDays}{" "}
              <span className="text-xl font-sans font-bold">Days</span>
            </>
          )}
        </h1>
        {ymd && (
          <p className="text-xs font-medium opacity-70 mt-1">
            {ymd.years > 0 &&
              `${ymd.years} ${ymd.years === 1 ? "Year" : "Years"}, `}
            {ymd.months > 0 &&
              `${ymd.months} ${ymd.months === 1 ? "Month" : "Months"}, `}
            {ymd.days} {ymd.days === 1 ? "Day" : "Days"}
          </p>
        )}
      </div>

      <div className="pt-2 border-t border-black/5 flex items-center justify-around text-xs font-medium opacity-80">
        <span className="flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5" style={{ color: primaryColor }} />
          Since{" "}
          {start.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          })}
        </span>
      </div>
    </div>
  );
}
