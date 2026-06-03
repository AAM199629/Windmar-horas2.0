"use client"

import { useState, useEffect, useMemo } from 'react'
import { Users, Clock, Zap, ZapOff, Search, ChevronDown } from 'lucide-react'
import { KpiCard } from '@/components/ui/kpi-card'
import { PageHeader } from '@/components/ui/page-header'
import { SkeletonKpiStrip, SkeletonCard } from '@/components/ui/skeleton'
import { ErrorBanner } from '@/components/ui/error-banner'
import { EmptyState } from '@/components/ui/empty-state'
import { EmployeeCard } from './employee-card'
import { NominaSection } from './nomina-section'
import { cn, formatHours } from '@/lib/utils'
import type { EmployeeSummary, NominaEntry } from '@/lib/types'

interface ShiftResponse {
  employees: EmployeeSummary[]
  weekFrom?: string
  weekTo?: string
}

interface NominaResponse {
  entries: NominaEntry[]
}

function getWeekDates(from: string, to: string): string[] {
  const dates: string[] = []
  const d = new Date(from + 'T12:00:00')
  const end = new Date(to + 'T12:00:00')
  while (d <= end && dates.length < 7) {
    dates.push(d.toISOString().slice(0, 10))
    d.setDate(d.getDate() + 1)
  }
  return dates
}

function getDefaultWeek(): { from: string; to: string } {
  const now = new Date()
  const day = now.getDay()
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((day + 6) % 7))
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  const fmt = (d: Date) => d.toISOString().slice(0, 10)
  return { from: fmt(monday), to: fmt(sunday) }
}

export function HorasClient() {
  const defaultWeek = getDefaultWeek()
  const [from, setFrom] = useState(defaultWeek.from)
  const [to,   setTo]   = useState(defaultWeek.to)

  const [data,    setData]    = useState<ShiftResponse | null>(null)
  const [nomina,  setNomina]  = useState<NominaEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const [userRole] = useState<'admin' | 'supervisor' | 'viewer'>('admin') // TODO: from session

  const [search,     setSearch]     = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [supFilter,  setSupFilter]  = useState('')

  async function fetchData() {
    setLoading(true)
    setError(null)
    try {
      const [shiftRes, nomRes] = await Promise.all([
        fetch(`/api/stip/shifts?from=${from}&to=${to}`),
        fetch(`/api/nomina/${from}_${to}`),
      ])
      if (!shiftRes.ok) throw new Error('Error cargando turnos')
      const shiftData: ShiftResponse = await shiftRes.json()
      setData(shiftData)
      if (nomRes.ok) {
        const nomData: NominaResponse = await nomRes.json()
        setNomina(nomData.entries ?? [])
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [from, to]) // eslint-disable-line react-hooks/exhaustive-deps

  const weekDates = useMemo(() => getWeekDates(from, to), [from, to])

  // KPIs
  const employees    = data?.employees ?? []
  const totalEmployees = employees.length
  const totalShifts    = employees.reduce((s, e) => s + e.days.length, 0)
  const totalHoursSin  = employees.reduce((s, e) => s + e.horasSinACO, 0)
  const totalHoursCon  = employees.reduce((s, e) => s + e.horasConACO, 0)

  // Filters
  const roleOptions = useMemo(() => {
    const set = new Set(nomina.map((n) => n.salesRole).filter(Boolean))
    return Array.from(set)
  }, [nomina])

  const supOptions = useMemo(() => {
    const set = new Set<string>()
    // We'd need supervisor info per employee — placeholder
    return Array.from(set)
  }, [])

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      if (search && !e.name.toLowerCase().includes(search.toLowerCase()) && !e.email.toLowerCase().includes(search.toLowerCase())) return false
      const nom = nomina.find((n) => n.email === e.email)
      if (roleFilter && nom?.salesRole !== roleFilter) return false
      return true
    })
  }, [employees, search, roleFilter, nomina])

  // Group by role for display
  const grouped = useMemo(() => {
    const map = new Map<string, EmployeeSummary[]>()
    filtered.forEach((e) => {
      const nom = nomina.find((n) => n.email === e.email)
      const role = nom?.salesRole ?? 'Sin rol'
      const arr = map.get(role) ?? []
      arr.push(e)
      map.set(role, arr)
    })
    return map
  }, [filtered, nomina])

  return (
    <div className="space-y-6 animate-[fade-in_.3s_ease-out]">
      <PageHeader
        title="Análisis de Horas"
        subtitle="Turnos, ACO y nómina por período"
        actions={
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500 sr-only" htmlFor="from-date">Desde</label>
            <input
              id="from-date"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#e88b0c]"
            />
            <span className="text-gray-400 text-xs">—</span>
            <label className="text-xs text-gray-500 sr-only" htmlFor="to-date">Hasta</label>
            <input
              id="to-date"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:border-[#e88b0c]"
            />
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {/* KPI strip */}
      {loading ? (
        <SkeletonKpiStrip count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Empleados"        value={totalEmployees}            icon={Users}  color="blue"   />
          <KpiCard label="Turnos Totales"   value={totalShifts}               icon={Clock}  color="purple" />
          <KpiCard label="Horas sin ACO"    value={formatHours(totalHoursSin)} icon={ZapOff} color="orange" />
          <KpiCard label="Horas con ACO"    value={formatHours(totalHoursCon)} icon={Zap}    color="green"  />
        </div>
      )}

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 bg-white rounded-xl border border-gray-200 card-shadow px-4 py-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empleado…"
            className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#e88b0c]"
            aria-label="Buscar empleado"
          />
        </div>

        {/* Role dropdown */}
        <div className="relative">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="appearance-none pl-3 pr-8 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#e88b0c] bg-white"
            aria-label="Filtrar por rol"
          >
            <option value="">Todos los roles</option>
            {roleOptions.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>

        <span className="text-xs text-gray-400">{filtered.length} empleados</span>
      </div>

      {/* Employee list */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No hay empleados"
          description="No se encontraron empleados para el período seleccionado."
        />
      ) : (
        <div className="space-y-6">
          {Array.from(grouped.entries()).map(([role, emps]) => (
            <div key={role}>
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 flex items-center gap-2">
                <span className={cn(
                  'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                  role.startsWith('Empleado') ? 'bg-blue-100 text-blue-800' :
                  role === 'Promotor' ? 'bg-green-100 text-green-800' :
                  role === 'Full Commission' ? 'bg-orange-100 text-orange-800' :
                  'bg-gray-100 text-gray-600'
                )}>
                  {role}
                </span>
                <span className="text-gray-400 font-normal">{emps.length} empleados</span>
              </h2>
              <div className="space-y-2">
                {emps.map((emp) => {
                  const nomEntry = nomina.find((n) => n.email === emp.email)
                  return (
                    <EmployeeCard
                      key={emp.email}
                      employee={emp}
                      weekDates={weekDates}
                      role={nomEntry?.salesRole}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Nomina section (admin/supervisor only) */}
      {!loading && (userRole === 'admin' || userRole === 'supervisor') && nomina.length > 0 && (
        <NominaSection weekKey={`${from}_${to}`} entries={nomina} />
      )}
    </div>
  )
}
