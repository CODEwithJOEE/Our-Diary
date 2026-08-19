"use client";

import { useState } from "react";
import { subscribeToPushNotifications } from "@/lib/notifications";
import { Bell } from "lucide-react";

export function EnableNotifications() {
  const [loading, setLoading] = useState(false);

  const handleEnable = async () => {
    setLoading(true);
    try {
      await subscribeToPushNotifications();
      alert("Notifications enabled! 💕");
    } catch (error) {
      console.error(error);
      alert("Failed to enable notifications.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleEnable}
      disabled={loading}
      className="w-full py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-2xl transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
    >
      <Bell className="w-4 h-4" />
      {loading ? "Enabling..." : "Enable Push Notifications"}
    </button>
  );
}
