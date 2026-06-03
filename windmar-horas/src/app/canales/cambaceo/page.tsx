import { DashboardShell } from '@/components/layout/dashboard-shell'
import { CambaceoPerformance } from '@/components/cambaceo/cambaceo-performance'

export default function CambaceoPage() {
  return (
    <DashboardShell>
      <CambaceoPerformance />
    </DashboardShell>
  )
}
