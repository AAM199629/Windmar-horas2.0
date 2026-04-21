"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useSupabaseRealtime } from "./use-supabase-realtime";
import type {
  LeaderboardMetric,
  LeaderboardView,
  LeaderboardResponse,
} from "@/types";

interface UseLeaderboardOptions {
  month?: number;  // 1-12
  year?: number;
  source?: string;
  view?: LeaderboardView;
  metric?: LeaderboardMetric;
}

export function useLeaderboard({
  month,
  year,
  source,
  view = "individual",
  metric = "deals",
}: UseLeaderboardOptions = {}) {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const queryKey = ["leaderboard", { month, year, source, view, metric }];

  const params = new URLSearchParams();
  if (month) params.set("month", String(month));
  if (year) params.set("year", String(year));
  if (source) params.set("source", source);
  if (view) params.set("view", view);
  if (metric) params.set("metric", metric);

  const query = useQuery<LeaderboardResponse>({
    queryKey,
    queryFn: async () => {
      const res = await fetch(`/api/leaderboard?${params.toString()}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "Failed to fetch leaderboard");
      }
      return res.json() as Promise<LeaderboardResponse>;
    },
    staleTime: 30_000, // 30 seconds
  });

  // Refresh materialized view on demand
  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetch("/api/leaderboard/refresh", { method: "POST" });
      await queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    } finally {
      setIsRefreshing(false);
    }
  }, [queryClient]);

  // Subscribe to deal changes → auto-refresh
  useSupabaseRealtime({
    table: "deals",
    onChange: useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
    }, [queryClient]),
  });

  return { ...query, isRefreshing, refresh };
}
