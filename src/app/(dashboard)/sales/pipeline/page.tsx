import type { Metadata } from "next";
import { GitBranch } from "lucide-react";
import { PipelineBoard } from "@/components/pipeline/pipeline-board";

export const metadata: Metadata = { title: "Pipeline" };

export default function PipelinePage() {
  return (
    <div className="flex flex-col h-full overflow-hidden space-y-4">
      {/* ── Page header ───────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#0D1654]/10">
          <GitBranch className="h-5 w-5 text-[#0D1654]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0D1654] leading-tight">Pipeline</h1>
          <p className="text-sm text-[#5A6070]">Drag deals between stages</p>
        </div>
      </div>

      {/* ── Kanban board ──────────────────────────────────────────────────────── */}
      <PipelineBoard />
    </div>
  );
}
