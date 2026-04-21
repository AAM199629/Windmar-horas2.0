"use client";

import { useUIStore } from "@/stores/ui-store";
import type { TimeFilter, TimeFilterPeriod } from "@/types";

const PERIOD_LABELS: Record<TimeFilterPeriod, string> = {
  this_month: "This Month",
  last_month: "Last Month",
  "3m": "3 Months",
  "6m": "6 Months",
  ytd: "YTD",
  all_time: "All Time",
  custom: "Custom",
};

export function useTimeFilter() {
  const { timeFilter, setTimeFilter } = useUIStore();

  function getDateRange(): { startDate: string; endDate: string } {
    const now = new Date();
    const endDate = now.toISOString().split("T")[0];

    if (timeFilter.period === "custom" && timeFilter.startDate) {
      return {
        startDate: timeFilter.startDate,
        endDate: timeFilter.endDate ?? endDate,
      };
    }

    let startDate: string;
    switch (timeFilter.period) {
      case "this_month": {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        startDate = start.toISOString().split("T")[0];
        break;
      }
      case "last_month": {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0);
        return {
          startDate: start.toISOString().split("T")[0],
          endDate: end.toISOString().split("T")[0],
        };
      }
      case "3m": {
        const start = new Date(now);
        start.setMonth(start.getMonth() - 3);
        startDate = start.toISOString().split("T")[0];
        break;
      }
      case "6m": {
        const start = new Date(now);
        start.setMonth(start.getMonth() - 6);
        startDate = start.toISOString().split("T")[0];
        break;
      }
      case "ytd": {
        startDate = `${now.getFullYear()}-01-01`;
        break;
      }
      case "all_time":
      default:
        startDate = "2020-01-01";
        break;
    }

    return { startDate, endDate };
  }

  return {
    timeFilter,
    setTimeFilter,
    getDateRange,
    label: PERIOD_LABELS[timeFilter.period],
  };
}
