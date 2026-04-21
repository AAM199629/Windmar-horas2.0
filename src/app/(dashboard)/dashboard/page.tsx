import type { Metadata } from "next";
import {
  LayoutDashboard,
  FileText,
  Users2,
  CheckCircle2,
  DollarSign,
  TrendingUp,
  GitBranch,
  Award,
} from "lucide-react";
import { KPICard } from "@/components/dashboard/kpi-card";
import { InstallList } from "@/components/dashboard/install-list";
import { AttentionAlerts } from "@/components/dashboard/attention-alerts";
import { formatCurrency } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

// ─── Data fetching (server-side, graceful fallback) ───────────────────────────

interface DashboardStats {
  totalDeals: number;
  myDeals: number;
  mentoredDeals: number;
  wonDeals: number;
  firstLineDeals: number;
  secondLineDeals: number;
  estimatedCommissions: number;
  pipelineValue: number;
  permitApprovedCount: number;
  stuckDealsCount: number;
}

interface UpcomingInstall {
  id: string;
  customerName: string;
  address: string;
  installDate: string | null;
  dealCode: string;
}

async function getDashboardStats(): Promise<DashboardStats | null> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3002";
    const res = await fetch(`${baseUrl}/api/dashboard/stats`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return res.json() as Promise<DashboardStats>;
  } catch {
    return null;
  }
}

async function getUpcomingInstalls(): Promise<UpcomingInstall[] | null> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3002";
    const res = await fetch(`${baseUrl}/api/dashboard/upcoming-installs`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) return null;
    return res.json() as Promise<UpcomingInstall[]>;
  } catch {
    return null;
  }
}

// ─── Current date for greeting ────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function formatDisplayDate(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

// ─── DashboardPage ────────────────────────────────────────────────────────────

export default async function DashboardPage() {
  // Fetch data with graceful fallbacks
  const [stats, installs] = await Promise.all([
    getDashboardStats(),
    getUpcomingInstalls(),
  ]);

  // Normalize installs for the component
  const normalizedInstalls = installs ?? [];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* ── Greeting header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <h1 className="text-2xl font-bold text-[#0D1654]">
              {getGreeting()}, Angel!
            </h1>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-[#E88B0C]/15 text-[#E88B0C] border border-[#E88B0C]/30">
              Admin
            </span>
          </div>
          <p className="text-sm text-[#5A6070]">{formatDisplayDate()}</p>
        </div>
        <div className="flex items-center gap-2">
          <LayoutDashboard className="h-5 w-5 text-[#5A6070]/70" />
          <span className="text-sm text-[#5A6070]">Windmar Command PR</span>
        </div>
      </div>

      {/* ── Data notice if API not ready ─────────────────────────────────────── */}
      {!stats && (
        <div className="flex items-center gap-3 px-4 py-3 bg-[#F4F6FB] border border-[#1565C0]/20 rounded-lg text-sm">
          <span className="text-[#1565C0]">⚠</span>
          <p className="text-[#0D1654]">
            Dashboard stats are loading or unavailable — data will appear once the API is connected.
          </p>
        </div>
      )}

      {/* ── Row 1: Personal KPIs ──────────────────────────────────────────────── */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6070]/70 mb-3">
          Your Performance
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            label="Total Deals"
            value={stats?.totalDeals ?? "—"}
            subValue={stats ? `${stats.wonDeals} won` : "Connecting..."}
            icon={FileText}
            accentColor="amber"
          />
          <KPICard
            label="My Deals"
            value={stats?.myDeals ?? "—"}
            subValue={stats ? "Direct closings" : undefined}
            icon={Award}
            accentColor="amber"
          />
          <KPICard
            label="Mentored"
            value={stats?.mentoredDeals ?? "—"}
            subValue={stats ? "Team-assisted" : undefined}
            icon={Users2}
            accentColor="blue"
          />
          <KPICard
            label="Won Deals"
            value={stats?.wonDeals ?? "—"}
            subValue={stats ? "PTO approved" : undefined}
            icon={CheckCircle2}
            accentColor="green"
          />
        </div>
      </div>

      {/* ── Row 2: Financial KPIs ─────────────────────────────────────────────── */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6070]/70 mb-3">
          Financials &amp; Pipeline
        </p>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            label="1st Line"
            value={stats?.firstLineDeals ?? "—"}
            subValue={stats ? "Direct override deals" : undefined}
            icon={TrendingUp}
            accentColor="amber"
          />
          <KPICard
            label="2nd Line"
            value={stats?.secondLineDeals ?? "—"}
            subValue={stats ? "Indirect override deals" : undefined}
            icon={TrendingUp}
            accentColor="amber"
          />
          <KPICard
            label="Est. Commissions"
            value={stats ? formatCurrency(stats.estimatedCommissions, { compact: true }) : "—"}
            subValue={stats ? "This month" : "Connecting..."}
            icon={DollarSign}
            accentColor="green"
          />
          <KPICard
            label="Pipeline Value"
            value={stats ? formatCurrency(stats.pipelineValue, { compact: true }) : "—"}
            subValue={stats ? "Active deals EPC" : undefined}
            icon={GitBranch}
            accentColor="blue"
          />
        </div>
      </div>

      {/* ── Bottom widgets ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InstallList
          deals={normalizedInstalls}
          isLoading={false}
          error={!installs ? "Unable to load installs. Check back shortly." : null}
        />
        <AttentionAlerts
          permitApprovedCount={stats?.permitApprovedCount ?? 0}
          stuckDealsCount={stats?.stuckDealsCount ?? 0}
          isLoading={false}
        />
      </div>
    </div>
  );
}
