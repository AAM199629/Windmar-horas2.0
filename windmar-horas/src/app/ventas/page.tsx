import { DashboardShell } from '@/components/layout/dashboard-shell'
import { VentasClient } from '@/components/ventas/ventas-client'

export default function VentasPage() {
  return (
    <DashboardShell>
      <VentasClient />
    </DashboardShell>
  )
}
