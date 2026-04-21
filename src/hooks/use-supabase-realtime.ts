"use client";

import { useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";

interface UseSupabaseRealtimeOptions {
  /** Supabase table to listen on */
  table: string;
  /** Filter string, e.g. "consultant_id=eq.abc123" */
  filter?: string;
  /** Called on INSERT, UPDATE, or DELETE */
  onChange: (payload: Record<string, unknown>) => void;
}

/**
 * Subscribe to Supabase Realtime changes on a table.
 * Automatically unsubscribes on unmount.
 */
export function useSupabaseRealtime({
  table,
  filter,
  onChange,
}: UseSupabaseRealtimeOptions) {
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const channelName = `realtime-${table}-${filter ?? "all"}`;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = supabase.channel(channelName).on<any>(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table,
        ...(filter ? { filter } : {}),
      },
      (payload) => {
        onChange(payload as Record<string, unknown>);
      }
    );

    channelRef.current = query.subscribe();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [table, filter, onChange]);
}
