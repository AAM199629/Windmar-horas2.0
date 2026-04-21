"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  LayoutDashboard,
  Trophy,
  FileText,
  GitBranch,
  Zap,
  DollarSign,
  Users,
  Shield,
  Calculator,
  X,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores/ui-store";

// ─── Quick nav items ───────────────────────────────────────────────────────────

const QUICK_NAV = [
  { label: "Dashboard",   href: "/dashboard",         icon: LayoutDashboard, category: "Pages"   },
  { label: "Leaderboard", href: "/leaderboard",        icon: Trophy,          category: "Pages"   },
  { label: "Pipeline",    href: "/sales/pipeline",     icon: GitBranch,       category: "Sales"   },
  { label: "Deals",       href: "/sales/deals",        icon: FileText,        category: "Sales"   },
  { label: "Closing Hub", href: "/sales/closing-hub",  icon: Zap,             category: "Sales"   },
  { label: "Commissions", href: "/commissions",         icon: DollarSign,      category: "Pages"   },
  { label: "Leads",       href: "/leads",              icon: Users,           category: "Pages"   },
  { label: "Claims",      href: "/roofing/claims",     icon: Shield,          category: "Roofing" },
  { label: "Quotes",      href: "/roofing/quotes",     icon: Calculator,      category: "Roofing" },
];

// ─── API search types ──────────────────────────────────────────────────────────

interface SearchDeal {
  id: string;
  dealCode: string;
  customerName: string;
  stage: string;
  systemSizeKw: number | null;
  consultant: { name: string } | null;
}

interface SearchLead {
  id: string;
  dealCode: string;
  customerName: string;
  status: string;
  consultant: { name: string } | null;
}

interface SearchUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface SearchResponse {
  deals: SearchDeal[];
  leads: SearchLead[];
  users: SearchUser[];
  query: string;
}

// ─── Stage / status badge colours ─────────────────────────────────────────────

function stageBadgeClass(stage: string): string {
  const map: Record<string, string> = {
    signed:                  "bg-blue-100 text-blue-700",
    pre_engineering:         "bg-purple-100 text-purple-700",
    engineering_complete:    "bg-indigo-100 text-indigo-700",
    ntp_submitted:           "bg-yellow-100 text-yellow-700",
    ntp_approved:            "bg-[#E88B0C]/15 text-[#E88B0C]",
    permit_submitted:        "bg-orange-100 text-orange-700",
    permit_approved:         "bg-emerald-100 text-emerald-700",
    installation_scheduled:  "bg-teal-100 text-teal-700",
    installed:               "bg-green-100 text-green-700",
    inspection_passed:       "bg-green-100 text-green-700",
    pto_submitted:           "bg-cyan-100 text-cyan-700",
    pto_approved:            "bg-green-100 text-green-700",
    cancelled:               "bg-red-100 text-red-600",
  };
  return map[stage] ?? "bg-[#F4F6FB] text-[#5A6070]";
}

function statusBadgeClass(status: string): string {
  const map: Record<string, string> = {
    new:             "bg-blue-100 text-blue-700",
    appointment_set: "bg-[#E88B0C]/15 text-[#E88B0C]",
    sat_down:        "bg-purple-100 text-purple-700",
    proposal:        "bg-indigo-100 text-indigo-700",
    credit_fail:     "bg-red-100 text-red-600",
    sold:            "bg-emerald-100 text-emerald-700",
    dq_lost:         "bg-[#F4F6FB] text-[#5A6070]",
  };
  return map[status] ?? "bg-[#F4F6FB] text-[#5A6070]";
}

function formatLabel(raw: string): string {
  return raw.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// ─── SearchModal ───────────────────────────────────────────────────────────────

export function SearchModal() {
  const { searchOpen, setSearchOpen } = useUIStore();
  const [query, setQuery]             = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchResults, setSearchResults] = useState<SearchResponse | null>(null);
  const [isSearching, setIsSearching]     = useState(false);

  const inputRef    = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router      = useRouter();

  // ── Filtered quick nav ───────────────────────────────────────────────────────
  const filteredNav = query.trim()
    ? QUICK_NAV.filter(
        (item) =>
          item.label.toLowerCase().includes(query.toLowerCase()) ||
          item.category.toLowerCase().includes(query.toLowerCase())
      )
    : QUICK_NAV;

  // ── Debounced API search ─────────────────────────────────────────────────────
  const doSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setSearchResults(null);
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q.trim())}`);
      if (res.ok) {
        const data = (await res.json()) as SearchResponse;
        setSearchResults(data);
      } else {
        setSearchResults(null);
      }
    } catch {
      setSearchResults(null);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length >= 2) {
      debounceRef.current = setTimeout(() => doSearch(query), 200);
    } else {
      setSearchResults(null);
      setIsSearching(false);
    }
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, doSearch]);

  // ── Flat list for keyboard nav ────────────────────────────────────────────────
  type NavItem =
    | { kind: "nav";    href: string; label: string; category: string; icon: React.ElementType }
    | { kind: "deal";   id: string; dealCode: string; customerName: string; stage: string }
    | { kind: "lead";   id: string; dealCode: string; customerName: string; status: string }
    | { kind: "person"; id: string; name: string; role: string };

  const allItems: NavItem[] = [
    ...filteredNav.map((n) => ({ kind: "nav" as const, ...n })),
    ...(searchResults?.deals ?? []).map((d) => ({
      kind: "deal" as const,
      id: d.id,
      dealCode: d.dealCode,
      customerName: d.customerName,
      stage: d.stage,
    })),
    ...(searchResults?.leads ?? []).map((l) => ({
      kind: "lead" as const,
      id: l.id,
      dealCode: l.dealCode,
      customerName: l.customerName,
      status: l.status,
    })),
    ...(searchResults?.users ?? []).map((u) => ({
      kind: "person" as const,
      id: u.id,
      name: u.name,
      role: u.role,
    })),
  ];

  function navigate(item: NavItem) {
    if (item.kind === "nav")    { router.push(item.href); }
    if (item.kind === "deal")   { router.push(`/sales/deals/${item.id}`); }
    if (item.kind === "lead")   { router.push("/leads"); }
    if (item.kind === "person") { router.push("/leads"); }
    setSearchOpen(false);
  }

  useEffect(() => {
    if (searchOpen) {
      setQuery("");
      setActiveIndex(0);
      setSearchResults(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, allItems.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const item = allItems[activeIndex];
      if (item) navigate(item);
    } else if (e.key === "Escape") {
      setSearchOpen(false);
    }
  }

  if (!searchOpen) return null;

  const hasApiResults =
    searchResults &&
    (searchResults.deals.length > 0 ||
      searchResults.leads.length > 0 ||
      searchResults.users.length > 0);

  // Running index for active-item highlighting across sections
  let cursor = 0;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        onClick={() => setSearchOpen(false)}
      />

      {/* Modal */}
      <div className="fixed left-1/2 top-[20%] z-50 w-full max-w-lg -translate-x-1/2 px-4">
        <div className="bg-white rounded-xl shadow-2xl border border-[#e8ecf4] overflow-hidden">
          {/* Input row */}
          <div className="flex items-center gap-3 px-4 py-3 border-b border-[#e8ecf4]">
            <Search className="h-4 w-4 text-[#5A6070] shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search pages, deals, reps..."
              className="flex-1 text-sm text-[#0D1654] placeholder-[#5A6070] outline-none bg-transparent"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="text-[#5A6070] hover:text-[#0D1654]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <kbd className="flex items-center text-[10px] font-mono text-[#5A6070] border border-[#e8ecf4] rounded px-1.5 py-0.5">
              ESC
            </kbd>
          </div>

          {/* Results */}
          <div className="max-h-80 overflow-y-auto py-2">

            {/* ── Quick Nav section ─────────────────────────────────────────── */}
            {filteredNav.length > 0 && (
              <div>
                <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#5A6070]">
                  {query.trim() ? "Pages" : "Quick Nav"}
                </p>
                {filteredNav.map((item) => {
                  const idx = cursor++;
                  const Icon = item.icon;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.href}
                      className={cn(
                        "w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors",
                        isActive
                          ? "bg-[#E88B0C]/10 text-[#0D1654]"
                          : "text-[#0D1654] hover:bg-[#F4F6FB]"
                      )}
                      onClick={() => { router.push(item.href); setSearchOpen(false); }}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <div
                        className={cn(
                          "flex items-center justify-center w-7 h-7 rounded-md",
                          isActive ? "bg-[#E88B0C]/20" : "bg-[#F4F6FB]"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5",
                            isActive ? "text-[#E88B0C]" : "text-[#5A6070]"
                          )}
                        />
                      </div>
                      <span className="flex-1 font-medium">{item.label}</span>
                      <span className="text-xs text-[#5A6070]">{item.category}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* ── Searching indicator ───────────────────────────────────────── */}
            {isSearching && (
              <p className="px-4 py-3 text-center text-sm text-[#5A6070]">Searching…</p>
            )}

            {/* ── API results ───────────────────────────────────────────────── */}
            {!isSearching && hasApiResults && (
              <>
                {/* Deals */}
                {searchResults.deals.length > 0 && (
                  <div>
                    <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#5A6070] mt-1">
                      Deals
                    </p>
                    {searchResults.deals.map((deal) => {
                      const idx = cursor++;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={deal.id}
                          className={cn(
                            "w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors",
                            isActive
                              ? "bg-[#E88B0C]/10 text-[#0D1654]"
                              : "text-[#0D1654] hover:bg-[#F4F6FB]"
                          )}
                          onClick={() => {
                            router.push(`/sales/deals/${deal.id}`);
                            setSearchOpen(false);
                          }}
                          onMouseEnter={() => setActiveIndex(idx)}
                        >
                          <div
                            className={cn(
                              "flex items-center justify-center w-7 h-7 rounded-md shrink-0",
                              isActive ? "bg-[#E88B0C]/20" : "bg-[#F4F6FB]"
                            )}
                          >
                            <FileText
                              className={cn(
                                "h-3.5 w-3.5",
                                isActive ? "text-[#E88B0C]" : "text-[#5A6070]"
                              )}
                            />
                          </div>
                          <span className="font-mono text-[#E88B0C] text-xs shrink-0">
                            {deal.dealCode}
                          </span>
                          <span className="flex-1 font-medium truncate">{deal.customerName}</span>
                          <span
                            className={cn(
                              "text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0",
                              stageBadgeClass(deal.stage)
                            )}
                          >
                            {formatLabel(deal.stage)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Leads */}
                {searchResults.leads.length > 0 && (
                  <div>
                    <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#5A6070] mt-1">
                      Leads
                    </p>
                    {searchResults.leads.map((lead) => {
                      const idx = cursor++;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={lead.id}
                          className={cn(
                            "w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors",
                            isActive
                              ? "bg-[#E88B0C]/10 text-[#0D1654]"
                              : "text-[#0D1654] hover:bg-[#F4F6FB]"
                          )}
                          onClick={() => { router.push("/leads"); setSearchOpen(false); }}
                          onMouseEnter={() => setActiveIndex(idx)}
                        >
                          <div
                            className={cn(
                              "flex items-center justify-center w-7 h-7 rounded-md shrink-0",
                              isActive ? "bg-[#E88B0C]/20" : "bg-[#F4F6FB]"
                            )}
                          >
                            <Users
                              className={cn(
                                "h-3.5 w-3.5",
                                isActive ? "text-[#E88B0C]" : "text-[#5A6070]"
                              )}
                            />
                          </div>
                          <span className="font-mono text-[#E88B0C] text-xs shrink-0">
                            {lead.dealCode}
                          </span>
                          <span className="flex-1 font-medium truncate">{lead.customerName}</span>
                          <span
                            className={cn(
                              "text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0",
                              statusBadgeClass(lead.status)
                            )}
                          >
                            {formatLabel(lead.status)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* People */}
                {searchResults.users.length > 0 && (
                  <div>
                    <p className="px-4 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#5A6070] mt-1">
                      People
                    </p>
                    {searchResults.users.map((user) => {
                      const idx = cursor++;
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={user.id}
                          className={cn(
                            "w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm transition-colors",
                            isActive
                              ? "bg-[#E88B0C]/10 text-[#0D1654]"
                              : "text-[#0D1654] hover:bg-[#F4F6FB]"
                          )}
                          onClick={() => { router.push("/leads"); setSearchOpen(false); }}
                          onMouseEnter={() => setActiveIndex(idx)}
                        >
                          <div
                            className={cn(
                              "flex items-center justify-center w-7 h-7 rounded-md shrink-0",
                              isActive ? "bg-[#E88B0C]/20" : "bg-[#F4F6FB]"
                            )}
                          >
                            <User
                              className={cn(
                                "h-3.5 w-3.5",
                                isActive ? "text-[#E88B0C]" : "text-[#5A6070]"
                              )}
                            />
                          </div>
                          <span className="flex-1 font-medium truncate">{user.name}</span>
                          <span className="text-xs text-[#5A6070] shrink-0">
                            {formatLabel(user.role)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {/* ── No results at all ─────────────────────────────────────────── */}
            {!isSearching &&
              filteredNav.length === 0 &&
              !hasApiResults &&
              query.trim().length >= 2 && (
                <p className="px-4 py-6 text-center text-sm text-[#5A6070]">
                  No results for &quot;{query}&quot;
                </p>
              )}
          </div>

          {/* Footer */}
          <div className="border-t border-[#e8ecf4] px-4 py-2 flex items-center gap-4 text-[10px] text-[#5A6070]">
            <span className="flex items-center gap-1">
              <kbd className="border border-[#e8ecf4] rounded px-1 py-0.5 font-mono">↑↓</kbd>
              navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="border border-[#e8ecf4] rounded px-1 py-0.5 font-mono">↵</kbd>
              open
            </span>
            <span className="flex items-center gap-1">
              <kbd className="border border-[#e8ecf4] rounded px-1 py-0.5 font-mono">ESC</kbd>
              close
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
