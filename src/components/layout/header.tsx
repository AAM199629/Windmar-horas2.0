"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Search, Bell, ChevronRight } from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { useUIStore } from "@/stores/ui-store";

// ─── Pathname → title map ──────────────────────────────────────────────────────

const PATH_LABELS: Record<string, string> = {
  "/dashboard":        "Dashboard",
  "/leaderboard":      "Leaderboard",
  "/sales/pipeline":   "Pipeline",
  "/sales/deals":      "Deals",
  "/sales/closing-hub":"Closing Hub",
  "/commissions":      "Commissions",
  "/leads":            "Leads",
  "/roofing/claims":   "Claims",
  "/roofing/quotes":   "Quotes",
};

function getBreadcrumbs(pathname: string): string[] {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return ["Dashboard"];

  const crumbs: string[] = [];
  let current = "";
  for (const part of parts) {
    current += "/" + part;
    const label =
      PATH_LABELS[current] ??
      part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, " ");
    crumbs.push(label);
  }
  return crumbs;
}

// ─── Header ───────────────────────────────────────────────────────────────────

export function Header() {
  const pathname  = usePathname();
  const { setSearchOpen } = useUIStore();

  const breadcrumbs = getBreadcrumbs(pathname);
  const pageTitle   = breadcrumbs[breadcrumbs.length - 1] ?? "Dashboard";

  // Global Cmd+K shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [setSearchOpen]);

  // Hard-coded current user — in production this comes from Supabase Auth session
  const currentUser = {
    name:     "Angel Alverio",
    initials: getInitials("Angel Alverio"),
  };

  return (
    <header className="h-14 shrink-0 bg-white border-b border-[#e8ecf4] flex items-center px-6 gap-4">
      {/* Breadcrumb / page title */}
      <div className="flex items-center gap-1.5 flex-1 min-w-0">
        {breadcrumbs.length > 1 ? (
          <>
            {breadcrumbs.slice(0, -1).map((crumb, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span className="text-sm text-[#5A6070]">{crumb}</span>
                <ChevronRight className="h-3.5 w-3.5 text-[#5A6070]/50" />
              </span>
            ))}
            <span className="text-sm font-semibold text-[#0D1654]">{pageTitle}</span>
          </>
        ) : (
          <span className="text-sm font-semibold text-[#0D1654]">{pageTitle}</span>
        )}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Search trigger */}
        <button
          onClick={() => setSearchOpen(true)}
          className={cn(
            "flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-md border border-[#e8ecf4]",
            "bg-[#F4F6FB] hover:bg-[#eaecf4] text-[#5A6070] hover:text-[#0D1654]",
            "text-sm transition-colors group"
          )}
          aria-label="Open search (Cmd+K)"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="text-xs text-[#5A6070]/70 hidden sm:block">Search...</span>
          <kbd className="hidden sm:flex items-center gap-0.5 text-[10px] font-mono text-[#5A6070] bg-white border border-[#e8ecf4] rounded px-1 py-0.5 leading-none">
            <span>⌘</span>
            <span>K</span>
          </kbd>
        </button>

        {/* Notifications */}
        <button
          className="relative flex items-center justify-center w-9 h-9 rounded-lg hover:bg-[#F4F6FB] text-[#5A6070] hover:text-[#0D1654] transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#E88B0C]" />
        </button>

        {/* User avatar */}
        <button
          className="flex items-center justify-center w-8 h-8 rounded-full bg-[#E88B0C]/15 border-2 border-[#E88B0C]/40 hover:border-[#E88B0C] transition-colors"
          aria-label="User menu"
        >
          <span className="text-[#E88B0C] text-xs font-bold">
            {currentUser.initials}
          </span>
        </button>
      </div>
    </header>
  );
}
