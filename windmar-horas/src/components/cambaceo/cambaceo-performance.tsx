"use client"

import { useState, useEffect } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, RadialBarChart, RadialBar, Cell,
} from 'recharts'
import { ChevronDown } from 'lucide-react'
import { KpiCard } from '@/components/ui/kpi-card'
import { PageHeader } from '@/components/ui/page-header'
import { SkeletonKpiStrip, SkeletonChart, SkeletonTable } from '@/components/ui/skeleton'
import { ErrorBanner } from '@/components/ui/error-banner'
import { EmptyState } from '@/components/ui/empty-state'
import { cn } from '@/lib/utils'
import { CheckCircle, XCircle, Target, TrendingUp } from 'lucide-react'
import type { CambaceoPerformanceData } from '@/lib/types'

function RingChart({ rate }: { rate: number }) {
  const color = rate >= 80 ? '#22c55e' : rate >= 60 ? '#f59e0b' : '#ef4444'
  return (
    <div className="relative flex items-center justify-center" style={{ width: 120, height: 120 }}>
      <ResponsiveContainer width={120} height={120}>
        <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="100%" startAngle={90} endAngle={-270} data={[{ value: rate }]}>
          <RadialBar dataKey="value" cornerRadius={6} background={{ fill: '#f1f5f9' }}>
            <Cell fill={color} />
          </RadialBar>
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold tabular-nums" style={{ color }}>{rate.toFixed(0)}%</span>
        <span className="text-[10px] text-gray-400">completitud</span>
      </div>
    </div>
  )
}

export function CambaceoPerformance() {
  const now = new Date()
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const [month, setMonth] = useState(defaultMonth)
  const [data, setData]   = useState<CambaceoPerformanceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)

  async function fetchData() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/canales/cambaceo/performance?month=${month}`)
      if (!res.ok) throw new Error('Error cargando datos de cambaceo')
      setData(await res.json())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [month]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-8 animate-[fade-in_.3s_ease-out]">
      <PageHeader
        title="Cambaceo — Performance"
        subtitle="Completitud de turnos y ventas por canvassing"
        actions={
          <div className="relative">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#e88b0c]"
              aria-label="Seleccionar mes"
            />
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {loading ? (
        <>
          <SkeletonKpiStrip count={4} />
          <SkeletonChart height={240} />
          <SkeletonTable rows={8} cols={6} />
        </>
      ) : !data ? null : (
        <>
          {/* KPI strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Ring chart card */}
            <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5 border-l-4 border-l-green-500 flex items-center gap-4">
              <RingChart rate={data.totals.completionRate} />
              <div>
                <p className="text-xs text-gray-500 mb-1">Completitud Total</p>
                <p className="text-2xl font-bold tabular-nums text-gray-900">{data.totals.completionRate.toFixed(1)}%</p>
              </div>
            </div>
            <KpiCard label="Turnos Completados" value={data.totals.turnosCompleted} icon={CheckCircle} color="green" />
            <KpiCard label="Turnos Perdidos"    value={data.totals.turnosMissed}    icon={XCircle}     color="red"   />
            <KpiCard label="Ventas Cambaceo"    value={data.totals.ventasCambaceo}  icon={TrendingUp}  color="orange" />
          </div>

          {/* Weekly bar chart */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Turnos por Semana</h2>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={data.weeklyBreakdown} margin={{ top: 4, right: 8, left: 0, bottom: 4 }}>
                <XAxis dataKey="weekKey" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="turnosCompleted" name="Completados" fill="#22c55e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="turnosMissed"    name="Perdidos"    fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Coordinadores */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Coordinadores</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Coordinador', 'Leads', 'Ventas'].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.coordinadores.sort((a, b) => b.ventas - a.ventas).map((c) => (
                    <tr key={c.name} className="even:bg-gray-50 hover:bg-blue-50 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-gray-800">{c.name}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-gray-600">{c.leads}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-gray-900">{c.ventas}</td>
                    </tr>
                  ))}
                  {data.coordinadores.length === 0 && (
                    <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">Sin datos</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Vendedores */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Vendedores</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Vendedor', 'Supervisor', 'Completados', 'Perdidos', 'V. Cambaceo', 'Total Ventas', 'Mix %'].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.vendedores.sort((a, b) => b.ventasCambaceo - a.ventasCambaceo).map((v) => {
                    const mix = v.ventasTotales > 0 ? (v.ventasCambaceo / v.ventasTotales) * 100 : 0
                    return (
                      <tr key={v.email} className="even:bg-gray-50 hover:bg-blue-50 transition-colors">
                        <td className="px-4 py-2.5 font-medium text-gray-800 whitespace-nowrap">{v.name}</td>
                        <td className="px-4 py-2.5 text-gray-500 text-xs">{v.supervisor}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-green-700 font-medium">{v.turnosCompleted}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-red-600 font-medium">{v.turnosMissed}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-gray-900">{v.ventasCambaceo}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-gray-600">{v.ventasTotales}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden min-w-[48px]">
                              <div
                                className="h-full bg-amber-500 rounded-full transition-all duration-300"
                                style={{ width: `${Math.min(mix, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs tabular-nums text-gray-600 w-10 text-right">{mix.toFixed(0)}%</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {data.vendedores.length === 0 && (
                    <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Sin datos</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
