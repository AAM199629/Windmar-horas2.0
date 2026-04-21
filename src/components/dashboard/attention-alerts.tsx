import { AlertTriangle, CheckCircle2, Clock, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Alert item types ─────────────────────────────────────────────────────────

interface AlertItem {
  id: string;
  type: "permit_approved" | "stuck_deal" | "action_required";
  title: string;
  description: string;
  count?: number;
  href?: string;
}

// ─── Single alert row ─────────────────────────────────────────────────────────

const ALERT_STYLES = {
  permit_approved: {
    icon: CheckCircle2,
    iconClass: "text-emerald-500",
    bgClass: "bg-emerald-50",
    borderClass: "border-emerald-100",
    badgeClass: "bg-emerald-100 text-emerald-700",
  },
  stuck_deal: {
    icon: Clock,
    iconClass: "text-[#E88B0C]",
    bgClass: "bg-[#E88B0C]/5",
    borderClass: "border-[#E88B0C]/15",
    badgeClass: "bg-[#E88B0C]/15 text-[#E88B0C]",
  },
  action_required: {
    icon: AlertTriangle,
    iconClass: "text-red-500",
    bgClass: "bg-red-50",
    borderClass: "border-red-100",
    badgeClass: "bg-red-100 text-red-700",
  },
} as const;

function AlertRow({ alert }: { alert: AlertItem }) {
  const style = ALERT_STYLES[alert.type];
  const Icon = style.icon;

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer hover:opacity-80 transition-opacity",
        style.bgClass,
        style.borderClass
      )}
    >
      <div className="mt-0.5 shrink-0">
        <Icon className={cn("h-4 w-4", style.iconClass)} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-[#0D1654]">{alert.title}</p>
          {alert.count !== undefined && (
            <span
              className={cn(
                "text-xs font-bold px-1.5 py-0.5 rounded-full",
                style.badgeClass
              )}
            >
              {alert.count}
            </span>
          )}
        </div>
        <p className="text-xs text-[#5A6070] mt-0.5 leading-relaxed">
          {alert.description}
        </p>
      </div>

      <ChevronRight className="h-4 w-4 text-[#5A6070]/70 shrink-0 mt-0.5" />
    </div>
  );
}

// ─── AttentionAlerts ──────────────────────────────────────────────────────────

interface AttentionAlertsProps {
  permitApprovedCount?: number;
  stuckDealsCount?: number;
  isLoading?: boolean;
}

function AlertSkeleton() {
  return (
    <div className="space-y-2">
      {[...Array(2)].map((_, i) => (
        <div key={i} className="h-16 rounded-lg bg-[#F4F6FB] animate-pulse" />
      ))}
    </div>
  );
}

export function AttentionAlerts({
  permitApprovedCount = 0,
  stuckDealsCount = 0,
  isLoading = false,
}: AttentionAlertsProps) {
  const alerts: AlertItem[] = [];

  if (permitApprovedCount > 0) {
    alerts.push({
      id: "permit-approved",
      type: "permit_approved",
      title: "Permit Approved",
      description: `${permitApprovedCount} deal${permitApprovedCount !== 1 ? "s" : ""} ready to schedule installation.`,
      count: permitApprovedCount,
      href: "/sales/deals?stage=permit_approved",
    });
  }

  if (stuckDealsCount > 0) {
    alerts.push({
      id: "stuck-deals",
      type: "stuck_deal",
      title: "Stuck Deals 21+ Days",
      description: `${stuckDealsCount} deal${stuckDealsCount !== 1 ? "s" : ""} without a stage change in 3+ weeks.`,
      count: stuckDealsCount,
      href: "/sales/deals?filter=stuck",
    });
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-[#e8ecf4] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#e8ecf4]">
        <AlertTriangle className="h-4 w-4 text-[#E88B0C]" />
        <h3 className="text-sm font-semibold text-[#0D1654]">Needs Attention</h3>
        {(permitApprovedCount > 0 || stuckDealsCount > 0) && (
          <span className="ml-auto text-xs font-bold bg-red-100 text-red-600 rounded-full px-2 py-0.5">
            {permitApprovedCount + stuckDealsCount}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="p-3 space-y-2 min-h-[120px]">
        {isLoading ? (
          <AlertSkeleton />
        ) : alerts.length === 0 ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-300 mx-auto mb-2" />
            <p className="text-sm text-[#5A6070]/70">All clear — nothing needs attention</p>
          </div>
        ) : (
          alerts.map((alert) => (
            <AlertRow key={alert.id} alert={alert} />
          ))
        )}
      </div>
    </div>
  );
}
