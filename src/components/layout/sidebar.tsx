"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Trophy,
  GitBranch,
  FileText,
  Zap,
  DollarSign,
  Users,
  Shield,
  Calculator,
  ChevronRight,
} from "lucide-react";
import { cn, getInitials } from "@/lib/utils";

// ─── Nav structure ────────────────────────────────────────────────────────────

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isLeaderboard?: boolean;
}

interface NavSection {
  label: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: "",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      {
        label: "Leaderboard",
        href: "/leaderboard",
        icon: Trophy,
        isLeaderboard: true,
      },
    ],
  },
  {
    label: "Sales",
    items: [
      { label: "Pipeline", href: "/sales/pipeline", icon: GitBranch },
      { label: "Deals", href: "/sales/deals", icon: FileText },
      { label: "Closing Hub", href: "/sales/closing-hub", icon: Zap },
    ],
  },
  {
    label: "",
    items: [
      { label: "Commissions", href: "/commissions", icon: DollarSign },
      { label: "Leads", href: "/leads", icon: Users },
    ],
  },
  {
    label: "Roofing",
    items: [
      { label: "Claims", href: "/roofing/claims", icon: Shield },
      { label: "Quotes", href: "/roofing/quotes", icon: Calculator },
    ],
  },
];

// ─── Sidebar nav item ─────────────────────────────────────────────────────────

function SidebarNavItem({ item, isActive }: { item: NavItem; isActive: boolean }) {
  const Icon = item.icon;

  if (item.isLeaderboard) {
    return (
      <Link
        href={item.href}
        className={cn(
          "flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm font-medium transition-all duration-150 relative group",
          isActive
            ? "bg-[#E88B0C]/15 text-[#E88B0C]"
            : "text-white/75 hover:bg-white/8 hover:text-[#F5A623]"
        )}
      >
        {isActive && (
          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 bg-[#E88B0C] rounded-r-full" />
        )}
        <Icon
          className={cn(
            "h-4 w-4 shrink-0",
            isActive ? "text-[#E88B0C]" : "text-[#E88B0C]/60 group-hover:text-[#F5A623]"
          )}
        />
        <span className="flex-1">{item.label}</span>
        <span className="text-[10px] font-bold tracking-wide px-1.5 py-0.5 rounded-full bg-[#E88B0C]/20 text-[#F5A623] border border-[#E88B0C]/30">
          #1
        </span>
      </Link>
    );
  }

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg text-sm font-medium transition-all duration-150 relative",
        isActive
          ? "bg-[#E88B0C]/15 text-[#E88B0C]"
          : "text-white/70 hover:bg-white/8 hover:text-white"
      )}
    >
      {isActive && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 bg-[#E88B0C] rounded-r-full" />
      )}
      <Icon
        className={cn(
          "h-4 w-4 shrink-0",
          isActive ? "text-[#E88B0C]" : "text-white/40"
        )}
      />
      {item.label}
    </Link>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

export function Sidebar() {
  const pathname = usePathname();

  // Hard-coded current user — in production this comes from Supabase Auth session
  const currentUser = {
    name: "Angel Alverio",
    role: "Admin",
    initials: getInitials("Angel Alverio"),
  };

  function isActive(href: string): boolean {
    if (href === "/dashboard") return pathname === "/dashboard" || pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  }

  return (
    <aside className="w-60 shrink-0 bg-[#0D1654] flex flex-col overflow-y-auto border-r border-white/10">
      {/* Logo */}
      <div className="flex flex-col items-start justify-center px-4 py-2 shrink-0 border-b border-white/10 gap-0.5">
        <Image
          src="/windmar-logo-rev.png"
          alt="Windmar Home"
          width={120}
          height={52}
          className="object-contain object-left"
          priority
        />
        <p className="text-[9px] font-bold tracking-[0.2em] uppercase text-[#F5A623] pl-0.5">
          Command · Puerto Rico
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 space-y-0.5">
        {NAV_SECTIONS.map((section, sectionIdx) => (
          <div key={sectionIdx} className={sectionIdx > 0 ? "mt-2" : ""}>
            {section.label && (
              <p className="px-4 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/30 select-none">
                {section.label}
              </p>
            )}
            {section.items.map((item) => (
              <SidebarNavItem
                key={item.href}
                item={item}
                isActive={isActive(item.href)}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* User footer */}
      <div className="shrink-0 border-t border-white/10 p-3">
        <div className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/8 transition-colors cursor-pointer group">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-[#E88B0C]/20 border border-[#E88B0C]/40 shrink-0">
            <span className="text-[#E88B0C] text-xs font-bold">
              {currentUser.initials}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate leading-tight">
              {currentUser.name}
            </p>
            <span className="inline-block text-[10px] px-1.5 py-0.5 rounded-full bg-[#E88B0C]/15 text-[#E88B0C] font-medium leading-tight mt-0.5">
              {currentUser.role}
            </span>
          </div>
          <ChevronRight className="h-3.5 w-3.5 text-white/25 group-hover:text-white/50 transition-colors" />
        </div>
      </div>
    </aside>
  );
}
