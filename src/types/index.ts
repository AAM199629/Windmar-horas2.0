// ─── Windmar Command PR — Shared TypeScript types ─────────────────────────────
// These mirror the Prisma schema. Supabase-generated types live in types/supabase.ts
// (auto-generated via: supabase gen types typescript --local > src/types/supabase.ts)

export type UserRole =
  | "admin"
  | "branch_manager"
  | "team_leader"
  | "consultant"
  | "sales_assist";

export type LeadStatus =
  | "new"
  | "appointment_set"
  | "sat_down"
  | "proposal"
  | "credit_fail"
  | "sold"
  | "dq_lost";

export type DealStage =
  | "signed"
  | "pre_engineering"
  | "engineering_complete"
  | "ntp_submitted"
  | "ntp_approved"
  | "permit_submitted"
  | "permit_approved"
  | "installation_scheduled"
  | "installed"
  | "inspection_passed"
  | "pto_submitted"
  | "pto_approved"
  | "cancelled";

export type CommissionStatus = "estimated" | "partial" | "paid" | "chargeback";
export type CommissionType = "solar" | "battery" | "roofing" | "override" | "bonus";

// ─── User ─────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  zohoId: string;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  teamId?: string | null;
  managerId?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // derived
  initials?: string;
}

// ─── Team ─────────────────────────────────────────────────────────────────────

export interface Team {
  id: string;
  name: string;
  region: string;
  createdAt: string;
}

// ─── Lead ─────────────────────────────────────────────────────────────────────

export interface Lead {
  id: string;
  zohoId: string;
  dealCode: string;
  customerName: string;
  address: string;
  city?: string | null;
  municipio?: string | null;
  zipCode?: string | null;
  phone?: string | null;
  email?: string | null;
  status: LeadStatus;
  source?: string | null;
  consultantId?: string | null;
  salesAssistId?: string | null;
  appointmentDate?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  // relations
  consultant?: Pick<User, "id" | "name" | "avatarUrl"> | null;
}

// ─── Deal ─────────────────────────────────────────────────────────────────────

export interface Deal {
  id: string;
  zohoId: string;
  dealCode: string;
  leadId?: string | null;
  consultantId?: string | null;
  salesAssistId?: string | null;
  customerName: string;
  address: string;
  municipio?: string | null;
  stage: DealStage;
  systemSizeKw?: number | null;
  batteryCount?: number | null;
  epcValue?: number | null;
  closedDate?: string | null;
  installDate?: string | null;
  permitNumber?: string | null;
  permitStatus?: string | null;
  utility: string;
  financingType?: string | null;
  source?: string | null;
  stageChangedAt?: string | null;
  isCancelled: boolean;
  createdAt: string;
  updatedAt: string;
  // relations
  consultant?: Pick<User, "id" | "name" | "avatarUrl"> | null;
  salesAssist?: Pick<User, "id" | "name"> | null;
}

// ─── Commission ───────────────────────────────────────────────────────────────

export interface Commission {
  id: string;
  dealId: string;
  userId: string;
  type: CommissionType;
  lineLevel: "direct" | "first" | "second";
  amount: number;
  status: CommissionStatus;
  paidAmount: number;
  chargebackAmount: number;
  paymentDate?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  // relations
  deal?: Pick<Deal, "id" | "dealCode" | "customerName" | "systemSizeKw"> | null;
}

// ─── Leaderboard ──────────────────────────────────────────────────────────────

export type LeaderboardMetric =
  | "deals"
  | "kw"
  | "revenue"
  | "commission"
  | "avg_dollar_per_watt";

export type LeaderboardView = "individual" | "team";

export interface LeaderboardRanking {
  rank: number;
  userId: string;
  name: string;
  avatarUrl?: string | null;
  initials: string;
  teamId?: string | null;
  teamName?: string | null;
  deals: number;
  netDeals: number;
  cancelledDeals: number;
  kw: number;
  revenue: number;
  estimatedCommission: number;
  dollarPerWatt: number;
}

export interface LeaderboardSummary {
  totalDeals: number;
  netDeals: number;
  cancelledDeals: number;
  totalKw: number;
  totalRevenue: number;
  totalCommission: number;
  avgRevenue: number;
}

export interface LeaderboardResponse {
  period: string;
  summary: LeaderboardSummary;
  rankings: LeaderboardRanking[];
}

// ─── Time filter ──────────────────────────────────────────────────────────────

export type TimeFilterPeriod =
  | "this_month"
  | "last_month"
  | "3m"
  | "6m"
  | "ytd"
  | "all_time"
  | "custom";

export interface TimeFilter {
  period: TimeFilterPeriod;
  startDate?: string;
  endDate?: string;
}

// ─── API helpers ──────────────────────────────────────────────────────────────

export interface ApiError {
  error: string;
  code: string;
  details?: unknown;
}

export interface PaginatedResponse<T> {
  data: T[];
  count: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
