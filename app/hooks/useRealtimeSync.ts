"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

export function useRealtimeSync(
  coupleId: string | null,
  table: "entries" | "couples" | "comments",
  onUpdate?: (
    payload: RealtimePostgresChangesPayload<Record<string, unknown>>,
  ) => void,
) {
  const supabase = createClient();
  const router = useRouter();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!coupleId) return;

    // Filter by couple_id if the table has that column
    const filter =
      table === "couples" ? `id=eq.${coupleId}` : `couple_id=eq.${coupleId}`;

    const channel = supabase
      .channel(`realtime-${table}-${coupleId}`)
      .on(
        "postgres_changes",
        {
          event: "*", // Listen to INSERT, UPDATE, DELETE
          schema: "public",
          table: table,
          filter: filter,
        },
        (payload) => {
          // Refresh the page or trigger a callback
          if (onUpdate) {
            onUpdate(payload);
          } else {
            router.refresh(); // Simple: just refresh the page
          }
        },
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [coupleId, table, router, onUpdate, supabase]);

  return { isConnected };
}
