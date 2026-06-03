import { DashboardShell } from '@/components/layout/dashboard-shell'
import { HorasClient } from '@/components/horas/horas-client'

export default function HorasPage() {
  return (
    <DashboardShell>
      <HorasClient />
    </DashboardShell>
  )
}
