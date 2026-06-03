import { DashboardShell } from '@/components/layout/dashboard-shell'
import { AsalariadosClient } from '@/components/asalariados/asalariados-client'

export default function AsalariadosPage() {
  return (
    <DashboardShell>
      <AsalariadosClient />
    </DashboardShell>
  )
}
