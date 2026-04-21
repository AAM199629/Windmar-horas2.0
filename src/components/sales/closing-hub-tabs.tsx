"use client";

import React, { useState } from "react";
import {
  Zap,
  FileText,
  CheckSquare,
  Calculator,
  Rocket,
  DollarSign,
  Download,
  FileCheck,
  ChevronRight,
  Info,
  TrendingUp,
  Clock,
  Lightbulb,
} from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { calcSolarCommission, COMMISSION_RULES } from "@/lib/commission";

// ─── Tab definitions ──────────────────────────────────────────────────────────

type TabId = "contracts" | "checklist" | "calculators" | "fasttrack" | "pricing";

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "contracts",    label: "Contracts",    icon: FileText },
  { id: "checklist",   label: "Checklist",    icon: CheckSquare },
  { id: "calculators", label: "Calculators",  icon: Calculator },
  { id: "fasttrack",   label: "FastTrack",    icon: Rocket },
  { id: "pricing",     label: "Pricing",      icon: DollarSign },
];

// ─── Contracts Tab ────────────────────────────────────────────────────────────

const CONTRACT_TEMPLATES = [
  "Solar Purchase Agreement",
  "Solar Loan Agreement",
  "Battery Addendum",
  "Roof Repair Authorization",
  "NTP Authorization Letter",
  "Customer Credit Authorization",
];

function ContractsTab() {
  return (
    <div className="space-y-5">
      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 bg-[#E88B0C]/10 border border-[#E88B0C]/20 rounded-xl">
        <Info className="h-5 w-5 text-[#E88B0C] shrink-0 mt-0.5" />
        <p className="text-sm text-[#0D1654]">
          DocuSign integration is configured for Phase 2. Use the links below to access contract
          templates directly.
        </p>
      </div>

      {/* Template list */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        {CONTRACT_TEMPLATES.map((name, idx) => (
          <div
            key={name}
            className={cn(
              "flex items-center gap-4 px-5 py-3.5",
              idx !== CONTRACT_TEMPLATES.length - 1 && "border-b border-[#e8ecf4]"
            )}
          >
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-[#F4F6FB] shrink-0">
              <FileCheck className="h-4 w-4 text-[#5A6070]" />
            </div>
            <span className="flex-1 text-sm font-medium text-[#0D1654]">{name}</span>
            <div className="relative group">
              <button
                disabled
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-[#F4F6FB] text-[#5A6070] cursor-not-allowed border border-[#e8ecf4]"
              >
                <Download className="h-3.5 w-3.5" />
                Download Template
              </button>
              <div className="absolute right-0 bottom-full mb-2 hidden group-hover:flex items-center whitespace-nowrap bg-[#0D1654] text-white text-[11px] font-medium px-2.5 py-1.5 rounded-lg shadow-lg z-10">
                Coming in Phase 2
                <div className="absolute right-3 top-full border-4 border-transparent border-t-[#0D1654]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Checklist Tab ────────────────────────────────────────────────────────────

const CHECKLIST_SECTIONS = [
  {
    id: "signed_ntp",
    label: "Signed → NTP",
    items: [
      "Customer ID verified",
      "Credit check completed",
      "System design approved by engineer",
      "HOA approval obtained (if applicable)",
      "Utility interconnection application submitted",
    ],
  },
  {
    id: "ntp_install",
    label: "NTP → Install",
    items: [
      "NTP approved by LUMA Energy",
      "OGPE permit submitted",
      "Materials ordered and confirmed",
      "Install crew scheduled",
      "Customer notified of install date",
    ],
  },
  {
    id: "post_install_pto",
    label: "Post-Install → PTO",
    items: [
      "Installation inspection passed",
      "OGPE final inspection scheduled",
      "PTO application submitted to LUMA",
      "Customer orientation completed",
      "Referral request made",
    ],
  },
];

function ChecklistTab() {
  const [checked, setChecked] = useState<Set<string>>(new Set());

  function toggle(key: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <div className="space-y-5">
      {CHECKLIST_SECTIONS.map((section) => {
        const doneCount = section.items.filter((_, i) =>
          checked.has(`${section.id}:${i}`)
        ).length;
        const total = section.items.length;
        const allDone = doneCount === total;

        return (
          <div key={section.id} className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
            {/* Section header */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#F4F6FB] border-b border-[#e8ecf4]">
              <h3 className="text-sm font-semibold text-[#0D1654]">{section.label}</h3>
              <span
                className={cn(
                  "text-xs font-medium px-2.5 py-1 rounded-full",
                  allDone
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-[#E88B0C]/10 text-[#E88B0C]"
                )}
              >
                {doneCount} of {total} complete
              </span>
            </div>

            {/* Items */}
            <div className="divide-y divide-[#e8ecf4]">
              {section.items.map((item, i) => {
                const key = `${section.id}:${i}`;
                const isChecked = checked.has(key);
                return (
                  <label
                    key={key}
                    className="flex items-center gap-3.5 px-5 py-3 cursor-pointer hover:bg-[#F4F6FB] transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggle(key)}
                      className="w-4 h-4 rounded border-[#5A6070] accent-[#E88B0C] cursor-pointer"
                    />
                    <span
                      className={cn(
                        "text-sm",
                        isChecked ? "line-through text-[#5A6070]" : "text-[#0D1654]"
                      )}
                    >
                      {item}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Calculators Tab ──────────────────────────────────────────────────────────

type PanelType = "standard" | "premium";

function CalculatorsTab() {
  const [kw, setKw] = useState<number>(8);
  const [batteries, setBatteries] = useState<number>(0);
  const [panelType, setPanelType] = useState<PanelType>("standard");

  const premiumBonus = panelType === "premium" ? kw * 1000 * 0.05 : 0;
  const baseSolar = calcSolarCommission(kw, 0);
  const totalSolar = baseSolar + premiumBonus;
  const batteryBonus = batteries * COMMISSION_RULES.battery.flatRatePerUnit;
  const total = totalSolar + batteryBonus;

  const tiers = COMMISSION_RULES.solar.tiers;

  return (
    <div className="space-y-5">
      {/* Input card */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] p-5 space-y-4">
        <h3 className="text-sm font-semibold text-[#0D1654]">Solar Commission Calculator</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* System Size */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5A6070]">System Size (kW)</label>
            <input
              type="number"
              min={1}
              max={50}
              step={0.1}
              value={kw}
              onChange={(e) => setKw(Math.max(1, Math.min(50, parseFloat(e.target.value) || 1)))}
              className="w-full rounded-lg border border-[#e8ecf4] bg-[#F4F6FB] px-3 py-2 text-sm text-[#0D1654] focus:outline-none focus:ring-2 focus:ring-[#E88B0C]/30 focus:border-[#E88B0C]"
            />
          </div>

          {/* Battery Units */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5A6070]">Battery Units</label>
            <input
              type="number"
              min={0}
              max={10}
              step={1}
              value={batteries}
              onChange={(e) =>
                setBatteries(Math.max(0, Math.min(10, parseInt(e.target.value, 10) || 0)))
              }
              className="w-full rounded-lg border border-[#e8ecf4] bg-[#F4F6FB] px-3 py-2 text-sm text-[#0D1654] focus:outline-none focus:ring-2 focus:ring-[#E88B0C]/30 focus:border-[#E88B0C]"
            />
          </div>

          {/* Panel Type */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[#5A6070]">Solar Panel Type</label>
            <select
              value={panelType}
              onChange={(e) => setPanelType(e.target.value as PanelType)}
              className="w-full rounded-lg border border-[#e8ecf4] bg-[#F4F6FB] px-3 py-2 text-sm text-[#0D1654] focus:outline-none focus:ring-2 focus:ring-[#E88B0C]/30 focus:border-[#E88B0C]"
            >
              <option value="standard">Standard</option>
              <option value="premium">Premium (+$0.05/W)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results card */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e8ecf4] bg-[#F4F6FB]">
          <h3 className="text-sm font-semibold text-[#0D1654]">Commission Breakdown</h3>
        </div>

        <div className="divide-y divide-[#e8ecf4]">
          <div className="flex justify-between items-center px-5 py-3.5">
            <span className="text-sm text-[#5A6070]">Base Solar Commission</span>
            <span className="text-sm font-semibold text-[#0D1654]">
              {formatCurrency(baseSolar)}
            </span>
          </div>

          {panelType === "premium" && (
            <div className="flex justify-between items-center px-5 py-3.5">
              <span className="text-sm text-[#5A6070]">Premium Panel Bonus (+$0.05/W)</span>
              <span className="text-sm font-semibold text-[#0D1654]">
                {formatCurrency(premiumBonus)}
              </span>
            </div>
          )}

          <div className="flex justify-between items-center px-5 py-3.5">
            <span className="text-sm text-[#5A6070]">
              Battery Bonus ({batteries} × {formatCurrency(COMMISSION_RULES.battery.flatRatePerUnit)})
            </span>
            <span className="text-sm font-semibold text-[#0D1654]">
              {formatCurrency(batteryBonus)}
            </span>
          </div>

          <div className="flex justify-between items-center px-5 py-4 bg-[#E88B0C]/5">
            <span className="text-base font-bold text-[#0D1654]">Total Commission</span>
            <span className="text-xl font-bold text-[#E88B0C]">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>

      {/* Tier breakdown */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#e8ecf4] bg-[#F4F6FB]">
          <h3 className="text-sm font-semibold text-[#0D1654]">Rate Tiers</h3>
        </div>
        <div className="divide-y divide-[#e8ecf4]">
          {tiers.map((tier, idx) => {
            const label =
              idx === 0
                ? `≤ ${tier.maxKw} kW`
                : tier.maxKw === Infinity
                ? `> ${tiers[idx - 1].maxKw} kW`
                : `≤ ${tier.maxKw} kW`;

            const isActive =
              idx === 0
                ? kw <= tier.maxKw
                : tier.maxKw === Infinity
                ? kw > tiers[idx - 1].maxKw
                : kw > tiers[idx - 1].maxKw && kw <= tier.maxKw;

            return (
              <div
                key={idx}
                className={cn(
                  "flex items-center gap-4 px-5 py-3.5",
                  isActive && "bg-[#E88B0C]/5"
                )}
              >
                <div
                  className={cn(
                    "w-2 h-2 rounded-full shrink-0",
                    isActive ? "bg-[#E88B0C]" : "bg-[#e8ecf4]"
                  )}
                />
                <span
                  className={cn(
                    "text-sm flex-1",
                    isActive ? "font-semibold text-[#0D1654]" : "text-[#5A6070]"
                  )}
                >
                  {label}
                </span>
                <span
                  className={cn(
                    "text-sm font-mono",
                    isActive ? "font-bold text-[#E88B0C]" : "text-[#5A6070]"
                  )}
                >
                  ${tier.ratePerWatt.toFixed(2)}/W
                </span>
                {isActive && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-[#E88B0C] bg-[#E88B0C]/10 px-2 py-0.5 rounded-full">
                    Active
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── FastTrack Tab ────────────────────────────────────────────────────────────

const OBJECTIONS = [
  {
    objection: "Too expensive",
    response:
      "Highlight $0 down financing, LUMA bill savings, 25-year warranty",
  },
  {
    objection: "I need to think about it",
    response:
      "Show urgency: incentive deadlines, utility rate increases",
  },
  {
    objection: "I'll call you back",
    response:
      "Offer to schedule follow-up right now",
  },
];

const KEY_NUMBERS = [
  { label: "Puerto Rico avg electricity rate", value: "~$0.28/kWh (LUMA Energy)" },
  { label: "Typical 8 kW system monthly savings", value: "$180–220" },
  { label: "Federal ITC (Investment Tax Credit)", value: "30%" },
  { label: "OGPE permit processing", value: "4–8 weeks typical" },
];

const MOMENTUM_TIPS = [
  "Always get the appointment commitment before leaving",
  "Present digital proposal within 24 hours",
  "Follow up within 2 business days",
  "Use the Leaderboard for competitive motivation",
];

function FastTrackTab() {
  return (
    <div className="space-y-5">
      {/* Objections */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-[#e8ecf4] bg-[#F4F6FB]">
          <Lightbulb className="h-4 w-4 text-[#E88B0C]" />
          <h3 className="text-sm font-semibold text-[#0D1654]">Common Objections &amp; Responses</h3>
        </div>
        <div className="divide-y divide-[#e8ecf4]">
          {OBJECTIONS.map(({ objection, response }) => (
            <div key={objection} className="px-5 py-4 space-y-1">
              <div className="flex items-start gap-2">
                <ChevronRight className="h-4 w-4 text-[#E88B0C] shrink-0 mt-0.5" />
                <p className="text-sm font-semibold text-[#0D1654]">&quot;{objection}&quot;</p>
              </div>
              <p className="text-sm text-[#5A6070] pl-6">{response}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Key Numbers */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-[#e8ecf4] bg-[#F4F6FB]">
          <TrendingUp className="h-4 w-4 text-[#E88B0C]" />
          <h3 className="text-sm font-semibold text-[#0D1654]">Key Numbers to Know</h3>
        </div>
        <div className="divide-y divide-[#e8ecf4]">
          {KEY_NUMBERS.map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between px-5 py-3.5">
              <span className="text-sm text-[#5A6070]">{label}</span>
              <span className="text-sm font-semibold text-[#0D1654]">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Momentum Tips */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-[#e8ecf4] bg-[#F4F6FB]">
          <Zap className="h-4 w-4 text-[#E88B0C]" />
          <h3 className="text-sm font-semibold text-[#0D1654]">Deal Momentum Tips</h3>
        </div>
        <div className="divide-y divide-[#e8ecf4]">
          {MOMENTUM_TIPS.map((tip, idx) => (
            <div key={idx} className="flex items-center gap-3 px-5 py-3.5">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#E88B0C]/10 text-[#E88B0C] text-[11px] font-bold shrink-0">
                {idx + 1}
              </span>
              <span className="text-sm text-[#0D1654]">{tip}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Pricing Tab ──────────────────────────────────────────────────────────────

function PricingTab() {
  const tiers = COMMISSION_RULES.solar.tiers;
  const overrides = COMMISSION_RULES.overrides;

  return (
    <div className="space-y-5">
      {/* Pricing Tiers Table */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-[#e8ecf4] bg-[#F4F6FB]">
          <DollarSign className="h-4 w-4 text-[#E88B0C]" />
          <h3 className="text-sm font-semibold text-[#0D1654]">Pricing Tiers</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e8ecf4] bg-[#F4F6FB]">
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#5A6070] uppercase tracking-wide">System Size</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#5A6070] uppercase tracking-wide">Rate ($/W)</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#5A6070] uppercase tracking-wide">Est. Commission</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-[#5A6070] uppercase tracking-wide">Example: 10 kW</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e8ecf4]">
              {tiers.map((tier, idx) => {
                const prevMax = idx > 0 ? tiers[idx - 1].maxKw : 0;
                const label =
                  idx === 0
                    ? `≤ ${tier.maxKw} kW`
                    : tier.maxKw === Infinity
                    ? `> ${prevMax} kW`
                    : `≤ ${tier.maxKw} kW`;

                const estKw = tier.maxKw === Infinity ? 20 : tier.maxKw;
                const estCommission = formatCurrency(estKw * 1000 * tier.ratePerWatt);
                const estLabel = tier.maxKw === Infinity ? `—` : `${estCommission} (${estKw} kW)`;

                const example10kw =
                  idx === 0
                    ? "—"
                    : formatCurrency(10 * 1000 * tier.ratePerWatt);

                return (
                  <tr key={idx} className="hover:bg-[#F4F6FB] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#0D1654]">{label}</td>
                    <td className="px-5 py-3.5 font-mono text-[#E88B0C] font-semibold">
                      ${tier.ratePerWatt.toFixed(2)}/W
                    </td>
                    <td className="px-5 py-3.5 text-[#5A6070]">{estLabel}</td>
                    <td className="px-5 py-3.5 text-[#5A6070]">{example10kw}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Battery Pricing */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-[#e8ecf4] bg-[#F4F6FB]">
          <Clock className="h-4 w-4 text-[#E88B0C]" />
          <h3 className="text-sm font-semibold text-[#0D1654]">Battery Pricing</h3>
        </div>
        <div className="px-5 py-4 flex items-center justify-between">
          <span className="text-sm text-[#5A6070]">Commission per battery unit</span>
          <span className="text-sm font-bold text-[#E88B0C]">
            {formatCurrency(COMMISSION_RULES.battery.flatRatePerUnit)} / unit
          </span>
        </div>
      </div>

      {/* Override Structure */}
      <div className="bg-white rounded-xl border border-[#e8ecf4] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-3.5 border-b border-[#e8ecf4] bg-[#F4F6FB]">
          <TrendingUp className="h-4 w-4 text-[#E88B0C]" />
          <h3 className="text-sm font-semibold text-[#0D1654]">Override Structure</h3>
        </div>
        <div className="divide-y divide-[#e8ecf4]">
          <div className="flex items-center justify-between px-5 py-3.5">
            <div>
              <p className="text-sm font-medium text-[#0D1654]">Direct Sale</p>
              <p className="text-xs text-[#5A6070]">Full commission per tier</p>
            </div>
            <span className="text-sm font-semibold text-[#0D1654]">Per tier rate</span>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <div>
              <p className="text-sm font-medium text-[#0D1654]">1st Line Override</p>
              <p className="text-xs text-[#5A6070]">Mentor earns this when mentee closes</p>
            </div>
            <span className="text-sm font-semibold text-[#E88B0C] font-mono">
              ${overrides.firstLine.toFixed(2)}/W
            </span>
          </div>
          <div className="flex items-center justify-between px-5 py-3.5">
            <div>
              <p className="text-sm font-medium text-[#0D1654]">2nd Line Override</p>
              <p className="text-xs text-[#5A6070]">Flat rate per deal</p>
            </div>
            <span className="text-sm font-semibold text-[#E88B0C]">
              {formatCurrency(overrides.secondLine)} flat
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export function ClosingHubTabs() {
  const [activeTab, setActiveTab] = useState<TabId>("contracts");

  return (
    <div className="space-y-5">
      {/* Tab navigation */}
      <div className="flex items-center gap-1 p-1 bg-[#F4F6FB] rounded-xl border border-[#e8ecf4]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 flex-1 justify-center px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                isActive
                  ? "bg-white text-[#0D1654] shadow-sm border border-[#e8ecf4]"
                  : "text-[#5A6070] hover:text-[#0D1654] hover:bg-white/60"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-[#E88B0C]" : "text-current"
                )}
              />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      <div>
        {activeTab === "contracts"    && <ContractsTab />}
        {activeTab === "checklist"   && <ChecklistTab />}
        {activeTab === "calculators" && <CalculatorsTab />}
        {activeTab === "fasttrack"   && <FastTrackTab />}
        {activeTab === "pricing"     && <PricingTab />}
      </div>
    </div>
  );
}
