import type { Metadata } from "next";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { SearchModal } from "@/components/layout/search-modal";

export const metadata: Metadata = {
  title: {
    template: "%s | Windmar Command PR",
    default: "Windmar Command PR",
  },
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-[#F4F6FB]">
      {/* Sidebar — 240px fixed */}
      <Sidebar />

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Top header */}
        <Header />

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>

      {/* Global search modal (Cmd+K) */}
      <SearchModal />
    </div>
  );
}
