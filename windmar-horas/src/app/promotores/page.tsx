import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

export default function PromotoresPage() {
  return (
    <DashboardShell>
      <PageHeader title="Promotores" subtitle="Desempeño y comisiones de promotores" />
      <EmptyState
        title="Próximamente"
        description="El módulo de Promotores estará disponible en la próxima versión."
      />
    </DashboardShell>
  )
}
