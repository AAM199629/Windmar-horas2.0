import { DashboardShell } from '@/components/layout/dashboard-shell'
import { PageHeader } from '@/components/ui/page-header'

export default function AccountsPage() {
  return (
    <DashboardShell>
      <PageHeader title="Cuentas de Usuario" subtitle="Gestión de acceso al dashboard" />
      <div className="bg-white rounded-xl border border-gray-200 card-shadow p-8 text-center">
        <p className="text-gray-400 text-sm">Módulo de gestión de cuentas — próximamente.</p>
      </div>
    </DashboardShell>
  )
}
