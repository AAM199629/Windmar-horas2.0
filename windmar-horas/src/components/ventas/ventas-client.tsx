"use client"

import { useState, useEffect } from 'react'
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'
import { TrendingUp, TrendingDown, Users, Download, RefreshCw } from 'lucide-react'
import { KpiCard } from '@/components/ui/kpi-card'
import { PageHeader } from '@/components/ui/page-header'
import { SkeletonKpiStrip, SkeletonChart, SkeletonTable } from '@/components/ui/skeleton'
import { ErrorBanner } from '@/components/ui/error-banner'
import { EmptyState } from '@/components/ui/empty-state'
import { cn, formatPercent } from '@/lib/utils'
import { CHART_COLORS, PIPELINE_COLORS } from '@/lib/design-tokens'

interface VentasSummary {
  totalA: number
  totalB: number
  deltaPercent: number
  activeSellers: number
  asalariadoCount: number
  fullCommissionCount: number
  byRole: { role: string; ventasA: number; ventasB: number; delta: number }[]
  byLeadSource: { source: string; ventasA: number; ventasB: number; total: number }[]
  byBooth: { location: string; ventasA: number; ventasB: number; delta: number; cancelaciones: number }[]
  byCambaceo: { coordinador: string; leadsA: number; leadsB: number; ventasA: number; ventasB: number }[]
}

function DeltaBadge({ value }: { value: number }) {
  const pos = value > 0
  const neg = value < 0
  return (
    <span className={cn(
      'inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded',
      pos ? 'bg-green-50 text-green-700' : neg ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-600'
    )}>
      {pos ? <TrendingUp size={10} /> : neg ? <TrendingDown size={10} /> : null}
      {formatPercent(value)}
    </span>
  )
}

function HeatCell({ value, max }: { value: number; max: number }) {
  const opacity = max > 0 ? Math.min(value / max, 1) : 0
  return (
    <td
      className="px-4 py-2.5 text-right tabular-nums text-sm font-medium text-gray-700"
      style={{ backgroundColor: `rgba(30,42,74,${opacity * 0.35})` }}
    >
      {value}
    </td>
  )
}

export function VentasClient() {
  const today = new Date().toISOString().slice(0, 10)
  const [fromA, setFromA] = useState('')
  const [toA,   setToA]   = useState(today)
  const [fromB, setFromB] = useState('')
  const [toB,   setToB]   = useState(today)

  const [data,    setData]    = useState<VentasSummary | null>(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const [pdfBusy, setPdfBusy] = useState(false)

  async function fetchData() {
    if (!fromA || !fromB) return
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({ from_a: fromA, to_a: toA, from_b: fromB, to_b: toB })
      const res = await fetch(`/api/ventas/summary?${params}`)
      if (!res.ok) throw new Error('Error cargando datos de ventas')
      setData(await res.json())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { if (fromA && fromB) fetchData() }, [fromA, toA, fromB, toB]) // eslint-disable-line react-hooks/exhaustive-deps

  async function exportPdf() {
    setPdfBusy(true)
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas-pro'),
        import('jspdf'),
      ])
      const ignore = document.querySelectorAll('[data-pdf-ignore]')
      ignore.forEach((el) => (el as HTMLElement).style.display = 'none')
      const canvas = await html2canvas(document.getElementById('ventas-pdf-content')!, { scale: 1.5, useCORS: true })
      ignore.forEach((el) => (el as HTMLElement).style.display = '')
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'px', format: 'a4' })
      const { width, height } = pdf.internal.pageSize
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, width, height)
      pdf.save(`ventas-${fromA ?? ''}-${fromB ?? ''}.pdf`)
    } catch {
      // silent
    } finally {
      setPdfBusy(false)
    }
  }

  const maxBoothVentas = data ? Math.max(...data.byBooth.map((b) => Math.max(b.ventasA, b.ventasB)), 1) : 1

  return (
    <div className="space-y-8 animate-[fade-in_.3s_ease-out]" id="ventas-pdf-content">
      <PageHeader
        title="Ventas"
        subtitle="Comparativa de períodos A vs B"
        actions={
          <button
            type="button"
            data-pdf-ignore
            onClick={exportPdf}
            disabled={pdfBusy || !data}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#1e2a4a] text-white text-sm font-medium rounded-lg hover:bg-[#2a3a63] disabled:opacity-50 transition-colors"
          >
            {pdfBusy ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
            Exportar PDF
          </button>
        }
      />

      {/* Period selectors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-pdf-ignore>
        {[
          { label: 'Período A', from: fromA, to: toA, setFrom: setFromA, setTo: setToA },
          { label: 'Período B', from: fromB, to: toB, setFrom: setFromB, setTo: setToB },
        ].map(({ label, from, to, setFrom, setTo }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 card-shadow p-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">{label}</p>
            <div className="flex items-center gap-2">
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)}
                className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#e88b0c]"
                aria-label={`Inicio ${label}`} />
              <span className="text-gray-400">—</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)}
                className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#e88b0c]"
                aria-label={`Fin ${label}`} />
            </div>
          </div>
        ))}
      </div>

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {!fromA || !fromB ? (
        <EmptyState title="Selecciona períodos" description="Define los dos períodos de comparación para ver el análisis de ventas." />
      ) : loading ? (
        <>
          <SkeletonKpiStrip count={4} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SkeletonChart height={280} />
            <SkeletonChart height={280} />
          </div>
          <SkeletonTable rows={6} cols={5} />
        </>
      ) : !data ? null : (
        <>
          {/* KPI strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard label="Ventas A"        value={data.totalA}              icon={TrendingUp}   color="blue"   />
            <KpiCard label="Ventas B"        value={data.totalB}              icon={TrendingUp}   color="green"  />
            <KpiCard
              label="Δ% A→B"
              value={`${data.deltaPercent >= 0 ? '+' : ''}${data.deltaPercent.toFixed(1)}%`}
              icon={data.deltaPercent >= 0 ? TrendingUp : TrendingDown}
              color={data.deltaPercent >= 0 ? 'green' : 'red'}
            />
            <KpiCard label="Vendedores Activos" value={data.activeSellers} icon={Users} color="purple" />
          </div>

          {/* Fuerza de ventas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Donut */}
            <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Fuerza de Ventas</h2>
              <div className="flex items-center gap-6">
                <ResponsiveContainer width={180} height={180}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Asalariado', value: data.asalariadoCount },
                        { name: 'Full Commission', value: data.fullCommissionCount },
                      ]}
                      cx="50%" cy="50%"
                      innerRadius={50} outerRadius={80}
                      dataKey="value"
                    >
                      <Cell fill="#1e2a4a" />
                      <Cell fill="#e88b0c" />
                    </Pie>
                    <Tooltip formatter={(v) => [v, 'vendedores']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-3">
                  {[
                    { label: 'Total', value: data.activeSellers, color: 'text-gray-800' },
                    { label: 'Asalariados', value: data.asalariadoCount, color: 'text-[#1e2a4a]' },
                    { label: 'Full Comm.', value: data.fullCommissionCount, color: 'text-[#e88b0c]' },
                  ].map(({ label, value, color }) => (
                    <div key={label}>
                      <p className="text-xs text-gray-400">{label}</p>
                      <p className={cn('text-xl font-bold tabular-nums', color)}>{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Programa asalariado */}
            <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Programa Asalariado</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-500 uppercase tracking-wide">
                      <th scope="col" className="text-left pb-2">Rol</th>
                      <th scope="col" className="text-right pb-2">A</th>
                      <th scope="col" className="text-right pb-2">B</th>
                      <th scope="col" className="text-right pb-2">Δ%</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {data.byRole.map((r) => {
                      const max = Math.max(r.ventasA, r.ventasB)
                      return (
                        <tr key={r.role}>
                          <td className="py-2 pr-3 text-gray-700 text-xs">{r.role}</td>
                          <td className="py-2 pr-3 text-right tabular-nums text-xs text-gray-600">
                            <div className="flex items-center justify-end gap-2">
                              {r.ventasA}
                              <span className="w-12 h-1.5 rounded-full bg-gray-100 overflow-hidden inline-block">
                                <span className="h-full bg-[#1e2a4a] rounded-full block"
                                  style={{ width: `${max > 0 ? (r.ventasA / max) * 100 : 0}%` }} />
                              </span>
                            </div>
                          </td>
                          <td className="py-2 pr-3 text-right tabular-nums text-xs text-gray-600">
                            <div className="flex items-center justify-end gap-2">
                              {r.ventasB}
                              <span className="w-12 h-1.5 rounded-full bg-gray-100 overflow-hidden inline-block">
                                <span className={cn('h-full rounded-full block', r.ventasB >= r.ventasA ? 'bg-green-500' : 'bg-red-400')}
                                  style={{ width: `${max > 0 ? (r.ventasB / max) * 100 : 0}%` }} />
                              </span>
                            </div>
                          </td>
                          <td className="py-2 text-right"><DeltaBadge value={r.delta} /></td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Lead Source */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Ventas por Lead Source</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-100">
                      <th scope="col" className="text-left pb-2">Fuente</th>
                      <th scope="col" className="text-right pb-2">A</th>
                      <th scope="col" className="text-right pb-2">B</th>
                      <th scope="col" className="text-right pb-2">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {data.byLeadSource.sort((a, b) => b.total - a.total).map((s) => (
                      <tr key={s.source} className="even:bg-gray-50 hover:bg-blue-50 transition-colors">
                        <td className="py-2 pr-3 text-gray-700 text-xs truncate max-w-[160px]">{s.source}</td>
                        <td className="py-2 px-2 text-right tabular-nums text-xs text-gray-600">{s.ventasA}</td>
                        <td className="py-2 px-2 text-right tabular-nums text-xs text-gray-600">{s.ventasB}</td>
                        <td className="py-2 text-right tabular-nums text-xs font-semibold text-gray-800">{s.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Top Lead Sources</h2>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie
                    data={data.byLeadSource.slice(0, 8)}
                    dataKey="total"
                    nameKey="source"
                    cx="50%" cy="50%"
                    innerRadius={55} outerRadius={100}
                    paddingAngle={2}
                  >
                    {data.byLeadSource.slice(0, 8).map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v, n) => [v, n]} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Booths HD & Malls */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Booths HD & Malls</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Ubicación', 'Ventas A', 'Ventas B', 'Δ%', 'Cancelaciones'].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.byBooth.map((b) => (
                    <tr key={b.location} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-4 py-2.5 text-sm font-medium text-gray-800">{b.location}</td>
                      <HeatCell value={b.ventasA} max={maxBoothVentas} />
                      <HeatCell value={b.ventasB} max={maxBoothVentas} />
                      <td className="px-4 py-2.5"><DeltaBadge value={b.delta} /></td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-sm text-gray-600">{b.cancelaciones}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cambaceo coordinadores */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Cambaceo — Coordinadores</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Coordinador', 'Leads A', 'Leads B', 'Ventas A', 'Ventas B'].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.byCambaceo.map((c) => (
                    <tr key={c.coordinador} className="even:bg-gray-50 hover:bg-blue-50 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-gray-800">{c.coordinador}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-gray-600">{c.leadsA}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-gray-600">{c.leadsB}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium text-gray-800">{c.ventasA}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-medium text-gray-800">{c.ventasB}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
