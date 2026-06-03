import { DashboardShell } from '@/components/layout/dashboard-shell'
import { BingoClient } from '@/components/bingo/bingo-client'

export default function BingoPage() {
  return (
    <DashboardShell>
      <BingoClient />
    </DashboardShell>
  )
}
