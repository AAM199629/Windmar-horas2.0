import { cn } from "@/lib/utils";
import type { DealStage, LeadStatus, CommissionStatus } from "@/types";

// ─── Color maps ───────────────────────────────────────────────────────────────

const DEAL_STAGE_STYLES: Record<DealStage, string> = {
  signed:                "bg-blue-50 text-blue-700 border-blue-200",
  pre_engineering:       "bg-indigo-50 text-indigo-700 border-indigo-200",
  engineering_complete:  "bg-violet-50 text-violet-700 border-violet-200",
  ntp_submitted:         "bg-amber-50 text-amber-700 border-amber-200",
  ntp_approved:          "bg-amber-50 text-amber-800 border-amber-300",
  permit_submitted:      "bg-orange-50 text-orange-700 border-orange-200",
  permit_approved:       "bg-lime-50 text-lime-700 border-lime-200",
  installation_scheduled:"bg-teal-50 text-teal-700 border-teal-200",
  installed:             "bg-emerald-50 text-emerald-700 border-emerald-200",
  inspection_passed:     "bg-green-50 text-green-700 border-green-200",
  pto_submitted:         "bg-cyan-50 text-cyan-700 border-cyan-200",
  pto_approved:          "bg-green-100 text-green-800 border-green-300",
  cancelled:             "bg-red-50 text-red-600 border-red-200",
};

const DEAL_STAGE_LABELS: Record<DealStage, string> = {
  signed:                "Signed",
  pre_engineering:       "Pre-Engineering",
  engineering_complete:  "Engineering Done",
  ntp_submitted:         "NTP Submitted",
  ntp_approved:          "NTP Approved",
  permit_submitted:      "Permit Submitted",
  permit_approved:       "Permit Approved",
  installation_scheduled:"Install Scheduled",
  installed:             "Installed",
  inspection_passed:     "Inspection Passed",
  pto_submitted:         "PTO Submitted",
  pto_approved:          "PTO Approved",
  cancelled:             "Cancelled",
};

const LEAD_STATUS_STYLES: Record<LeadStatus, string> = {
  new:             "bg-sky-50 text-sky-700 border-sky-200",
  appointment_set: "bg-blue-50 text-blue-700 border-blue-200",
  sat_down:        "bg-indigo-50 text-indigo-700 border-indigo-200",
  proposal:        "bg-violet-50 text-violet-700 border-violet-200",
  credit_fail:     "bg-red-50 text-red-600 border-red-200",
  sold:            "bg-green-50 text-green-700 border-green-200",
  dq_lost:         "bg-stone-100 text-stone-500 border-stone-200",
};

const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new:             "New",
  appointment_set: "Appt. Set",
  sat_down:        "Sat Down",
  proposal:        "Proposal",
  credit_fail:     "Credit Fail",
  sold:            "Sold",
  dq_lost:         "DQ / Lost",
};

const COMMISSION_STATUS_STYLES: Record<CommissionStatus, string> = {
  estimated:  "bg-amber-50 text-amber-700 border-amber-200",
  partial:    "bg-blue-50 text-blue-700 border-blue-200",
  paid:       "bg-green-50 text-green-700 border-green-200",
  chargeback: "bg-red-50 text-red-600 border-red-200",
};

const COMMISSION_STATUS_LABELS: Record<CommissionStatus, string> = {
  estimated:  "Estimated",
  partial:    "Partial",
  paid:       "Paid",
  chargeback: "Chargeback",
};

// ─── Type union ───────────────────────────────────────────────────────────────

type AnyStatus = DealStage | LeadStatus | CommissionStatus;

function resolveStyle(status: AnyStatus): string {
  if (status in DEAL_STAGE_STYLES) return DEAL_STAGE_STYLES[status as DealStage];
  if (status in LEAD_STATUS_STYLES) return LEAD_STATUS_STYLES[status as LeadStatus];
  if (status in COMMISSION_STATUS_STYLES) return COMMISSION_STATUS_STYLES[status as CommissionStatus];
  return "bg-stone-100 text-stone-600 border-stone-200";
}

function resolveLabel(status: AnyStatus): string {
  if (status in DEAL_STAGE_LABELS) return DEAL_STAGE_LABELS[status as DealStage];
  if (status in LEAD_STATUS_LABELS) return LEAD_STATUS_LABELS[status as LeadStatus];
  if (status in COMMISSION_STATUS_LABELS) return COMMISSION_STATUS_LABELS[status as CommissionStatus];
  return status;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface StatusBadgeProps {
  status: AnyStatus;
  size?: "sm" | "md";
  className?: string;
}

export function StatusBadge({ status, size = "md", className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border font-medium",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-xs",
        resolveStyle(status),
        className
      )}
    >
      {resolveLabel(status)}
    </span>
  );
}
