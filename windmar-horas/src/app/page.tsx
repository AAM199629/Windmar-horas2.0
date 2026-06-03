import { DashboardShell } from '@/components/layout/dashboard-shell'
import { HomeClient } from '@/components/home/home-client'

export default function HomePage() {
  return (
    <DashboardShell>
      <HomeClient />
    </DashboardShell>
  )
}
