"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client"; // 👈 Use the CLIENT version!
import { useRouter } from "next/navigation";

export function RealtimeWrapper({
  coupleId,
  children,
}: {
  coupleId: string | null;
  children: React.ReactNode;
}) {
  const supabase = createClient(); // ✅ This is safe in client components
  const router = useRouter();

  useEffect(() => {
    if (!coupleId) return;

    // Subscribe to entries changes
    const channel = supabase
      .channel(`entries-${coupleId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "entries",
          filter: `couple_id=eq.${coupleId}`,
        },
        (payload) => {
          router.refresh(); // Refresh the page to show new data
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "couples",
          filter: `id=eq.${coupleId}`,
        },
        (payload) => {
          router.refresh();
        },
      )
      .subscribe((status) => {
      });

    // Cleanup on unmount
    return () => {
      supabase.removeChannel(channel);
    };
  }, [coupleId, supabase, router]);

  return (
    <>
      {/* Optional: Show a "Live" indicator */}
      <div className="fixed bottom-20 right-4 z-50">
        <div className="flex items-center gap-1.5 text-[10px] font-medium opacity-50 bg-white/80 backdrop-blur-sm px-2 py-1 rounded-full shadow-sm">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span>Live</span>
        </div>
      </div>
      {children}
    </>
  );
}
