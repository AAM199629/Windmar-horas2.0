import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

export default function IndependientePage() {
  return (
    <DashboardShell>
      <PageHeader title="Canal Independiente" subtitle="Análisis de vendedores independientes" />
      <EmptyState
        title="Próximamente"
        description="El módulo de Canal Independiente estará disponible en la próxima versión."
      />
    </DashboardShell>
  )
}
