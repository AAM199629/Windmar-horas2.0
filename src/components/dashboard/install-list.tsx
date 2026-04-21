import { MapPin, Calendar } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";
import type { Deal } from "@/types";

// ─── Badge types ──────────────────────────────────────────────────────────────

type InstallBadge = "PAST" | "TODAY" | "UPCOMING" | "INSTALL";

function getInstallBadge(installDate: string | null | undefined): InstallBadge {
  if (!installDate) return "UPCOMING";
  const d = new Date(installDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (d < today)      return "PAST";
  if (d < tomorrow)   return "TODAY";
  return "INSTALL";
}

const BADGE_STYLES: Record<InstallBadge, string> = {
  PAST:     "bg-[#F4F6FB] text-[#5A6070]/70 border-[#e8ecf4]",
  TODAY:    "bg-[#E88B0C]/15 text-[#E88B0C] border-[#E88B0C]/30 font-semibold",
  UPCOMING: "bg-blue-50 text-blue-700 border-blue-200",
  INSTALL:  "bg-emerald-50 text-emerald-700 border-emerald-200",
};

// ─── Single install row ───────────────────────────────────────────────────────

interface InstallRowProps {
  deal: Partial<Deal> & {
    customerName: string;
    address: string;
    installDate?: string | null;
    dealCode: string;
  };
}

function InstallRow({ deal }: InstallRowProps) {
  const badge = getInstallBadge(deal.installDate);
  const isToday = badge === "TODAY";

  return (
    <div
      className={cn(
        "flex items-start gap-3 py-3 px-4 border-b border-[#F4F6FB] last:border-0 hover:bg-[#F4F6FB] transition-colors cursor-pointer",
        isToday && "bg-[#E88B0C]/5 hover:bg-[#E88B0C]/10"
      )}
    >
      {/* Badge */}
      <span
        className={cn(
          "mt-0.5 shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-md border uppercase tracking-wide",
          BADGE_STYLES[badge]
        )}
      >
        {badge}
      </span>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-[#0D1654] truncate">{deal.customerName}</p>
        <div className="flex items-center gap-1 mt-0.5">
          <MapPin className="h-3 w-3 text-[#5A6070]/70 shrink-0" />
          <span className="text-xs text-[#5A6070]/70 truncate">{deal.address}</span>
        </div>
      </div>

      {/* Date */}
      <div className="text-right shrink-0">
        <p className="text-xs text-[#5A6070] font-medium">
          {deal.installDate ? formatDate(deal.installDate, { short: true }) : "TBD"}
        </p>
        <p className="text-[10px] text-[#5A6070]/70 mt-0.5">{deal.dealCode}</p>
      </div>
    </div>
  );
}

// ─── InstallList ──────────────────────────────────────────────────────────────

interface InstallListProps {
  deals?: Array<Partial<Deal> & {
    customerName: string;
    address: string;
    installDate?: string | null;
    dealCode: string;
  }>;
  isLoading?: boolean;
  error?: string | null;
}

// Skeleton loader
function InstallSkeleton() {
  return (
    <div className="space-y-0">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="flex items-start gap-3 py-3 px-4 border-b border-[#F4F6FB] last:border-0">
          <div className="h-5 w-14 rounded-md bg-[#F4F6FB] animate-pulse" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3.5 w-32 rounded bg-[#F4F6FB] animate-pulse" />
            <div className="h-3 w-48 rounded bg-[#F4F6FB] animate-pulse" />
          </div>
          <div className="h-3.5 w-16 rounded bg-[#F4F6FB] animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export function InstallList({ deals, isLoading, error }: InstallListProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#e8ecf4]">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-[#5A6070]/70" />
          <h3 className="text-sm font-semibold text-[#0D1654]">Upcoming Installs</h3>
        </div>
        <span className="text-xs text-[#5A6070]/70">
          {deals ? `${deals.length} scheduled` : ""}
        </span>
      </div>

      {/* Body */}
      <div className="max-h-72 overflow-y-auto">
        {isLoading ? (
          <InstallSkeleton />
        ) : error ? (
          <div className="py-8 text-center text-sm text-[#5A6070]/70">{error}</div>
        ) : !deals || deals.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-[#5A6070]/70">No installs scheduled</p>
            <p className="text-xs text-[#5A6070]/50 mt-1">Deals with install dates will appear here</p>
          </div>
        ) : (
          deals.map((deal, idx) => (
            <InstallRow key={deal.id ?? idx} deal={deal} />
          ))
        )}
      </div>
    </div>
  );
}
