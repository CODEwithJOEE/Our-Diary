// app/components/DashboardWidgets.tsx
"use client";
import type { AppUser, Couple } from "@/types/database";
import dynamic from "next/dynamic";

const DaysTogetherCard = dynamic(() => import("./DaysTogetherCard"));
const MilestoneCountdown = dynamic(() => import("./MilestoneCountdown"));
const StatusWidget = dynamic(() => import("./StatusWidget"));

export default function DashboardWidgets({
  couple,
  user,
}: {
  couple: Couple;
  user: AppUser;
}) {
  return (
    <div className="space-y-4 mb-6">
      <DaysTogetherCard couple={couple} user={user} />
      <MilestoneCountdown couple={couple} user={user} />
      <StatusWidget couple={couple} user={user} />
    </div>
  );
}
