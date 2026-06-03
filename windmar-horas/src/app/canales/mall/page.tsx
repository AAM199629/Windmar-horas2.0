import { DashboardShell } from '@/components/layout/dashboard-shell'
import { MallDashboard } from '@/components/mall/mall-dashboard'

export default function MallPage() {
  return (
    <DashboardShell>
      <MallDashboard />
    </DashboardShell>
  )
}
