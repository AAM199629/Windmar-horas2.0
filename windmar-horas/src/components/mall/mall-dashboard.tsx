"use client"

import { useState, useEffect, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { ChevronDown } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { SkeletonChart, SkeletonTable } from '@/components/ui/skeleton'
import { ErrorBanner } from '@/components/ui/error-banner'
import { EmptyState } from '@/components/ui/empty-state'
import { DealModal } from './deal-modal'
import { LeadModal } from './lead-modal'
import type { MallBoothDealDetail, MallBoothLeadDetail } from '@/lib/types'
import { CHART_COLORS, PIPELINE_COLORS } from '@/lib/design-tokens'

const MONTHS = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']

interface MallData {
  deals: MallBoothDealDetail[]
  leads: MallBoothLeadDetail[]
}

export function MallDashboard() {
  const [year, setYear]   = useState(new Date().getFullYear())
  const [data, setData]   = useState<MallData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState<string | null>(null)

  const [dealModal, setDealModal] = useState<{ open: boolean; deals: MallBoothDealDetail[]; title: string }>({ open: false, deals: [], title: '' })
  const [leadModal, setLeadModal] = useState<{ open: boolean; leads: MallBoothLeadDetail[]; title: string }>({ open: false, leads: [], title: '' })

  async function fetchData() {
    setLoading(true)
    setError(null)
    try {
      const [dealsRes, leadsRes] = await Promise.all([
        fetch(`/api/canales/mall/deals?year=${year}`),
        fetch(`/api/canales/mall/leads?year=${year}`),
      ])
      if (!dealsRes.ok) throw new Error('Error cargando deals')
      if (!leadsRes.ok) throw new Error('Error cargando leads')
      setData({
        deals: await dealsRes.json(),
        leads: await leadsRes.json(),
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [year]) // eslint-disable-line react-hooks/exhaustive-deps

  // Derived data
  const { ventas: ventasByLoc, locations, pipelines } = useMemo(() => {
    if (!data) return { ventas: {}, locations: [], pipelines: [] }
    const ventas: Record<string, Record<string, Record<string, number>>> = {}
    const locSet = new Set<string>()
    const pipSet = new Set<string>()
    const activeDeals = data.deals.filter((d) => !d.isCancelled)
    for (const d of activeDeals) {
      const loc = d.location; const mo = d.month.slice(5, 7); const pipe = d.pipeline
      locSet.add(loc); pipSet.add(pipe)
      if (!ventas[loc]) ventas[loc] = {}
      if (!ventas[loc][mo]) ventas[loc][mo] = {}
      ventas[loc][mo][pipe] = (ventas[loc][mo][pipe] ?? 0) + 1
    }
    const locations = Array.from(locSet).sort()
    const pipelines = Array.from(pipSet)
    return { ventas, locations, pipelines }
  }, [data])

  const leadsByLoc = useMemo(() => {
    if (!data) return {}
    const result: Record<string, Record<string, number>> = {}
    for (const l of data.leads) {
      if (!result[l.location]) result[l.location] = {}
      const mo = l.month.slice(5, 7)
      result[l.location][mo] = (result[l.location][mo] ?? 0) + 1
    }
    return result
  }, [data])

  const barData = useMemo(() => {
    if (!data) return []
    const totals: Record<string, number> = {}
    for (const d of data.deals.filter((x) => !x.isCancelled)) {
      totals[d.location] = (totals[d.location] ?? 0) + 1
    }
    return Object.entries(totals).sort((a, b) => b[1] - a[1]).map(([loc, count]) => ({ loc, count }))
  }, [data])

  const ventas = ventasByLoc // alias for JSX

  const maxVentas = useMemo(() => {
    let max = 1
    Object.values(ventas).forEach((mMap) =>
      Object.values(mMap).forEach((pMap) => {
        const total = Object.values(pMap).reduce((s, v) => s + v, 0)
        if (total > max) max = total
      })
    )
    return max
  }, [ventas])

  function openDealModal(loc: string, month?: string) {
    const filtered = data!.deals.filter((d) =>
      d.location === loc && (month ? d.month.slice(5, 7) === month : true)
    )
    setDealModal({ open: true, deals: filtered, title: `${loc}${month ? ` — ${MONTHS[parseInt(month) - 1]}` : ''}` })
  }

  function openLeadModal(loc: string, month: string) {
    const filtered = data!.leads.filter((d) => d.location === loc && d.month.slice(5, 7) === month)
    setLeadModal({ open: true, leads: filtered, title: `Leads — ${loc} — ${MONTHS[parseInt(month) - 1]}` })
  }

  return (
    <div className="space-y-8 animate-[fade-in_.3s_ease-out]">
      <PageHeader
        title="Canal Mall / Home Depot"
        subtitle="Análisis de ventas y leads por ubicación y mes"
        actions={
          <div className="relative">
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="appearance-none pl-3 pr-8 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#e88b0c] bg-white"
              aria-label="Seleccionar año"
            >
              {[2023, 2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {loading ? (
        <div className="space-y-6">
          <SkeletonChart height={280} />
          <SkeletonTable rows={8} cols={14} />
        </div>
      ) : !data || data.deals.length === 0 ? (
        <EmptyState title="Sin datos" description="No hay deals para el año seleccionado." />
      ) : (
        <>
          {/* Section 1: Bar chart by location */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Ventas por Ubicación</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis dataKey="loc" type="category" width={140} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [v, 'Ventas']} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} label={{ position: 'insideRight', fontSize: 11, fill: '#fff' }}
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  onClick={(d: any) => d?.loc && openDealModal(d.loc)}>
                  {barData.map((_, i) => (
                    <Cell key={i} fill={i % 2 === 0 ? '#1e2a4a' : '#2a3a63'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Section 2: Monthly detail heatmap */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Detalle Mensual — Ventas</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200 sticky left-0 bg-gray-50 z-20 min-w-[140px]">Ubicación</th>
                    {MONTHS.map((m, i) => (
                      <th key={m} scope="col" className="px-3 py-2.5 text-center font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200 whitespace-nowrap">{m}</th>
                    ))}
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {locations.map((loc) => {
                    const locTotal = Object.values(ventas[loc] ?? {}).reduce((s, pMap) => s + Object.values(pMap).reduce((a, b) => a + b, 0), 0)
                    return (
                      <tr key={loc} className="hover:bg-blue-50/20 transition-colors">
                        <td className="px-3 py-2.5 font-medium text-gray-800 sticky left-0 bg-white z-10 border-r border-gray-100">{loc}</td>
                        {MONTHS.map((_, mi) => {
                          const mo = String(mi + 1).padStart(2, '0')
                          const pMap = ventas[loc]?.[mo] ?? {}
                          const count = Object.values(pMap).reduce((a, b) => a + b, 0)
                          const opacity = maxVentas > 0 ? Math.min(count / maxVentas, 1) : 0
                          return (
                            <td
                              key={mo}
                              className="px-3 py-2.5 text-center tabular-nums cursor-pointer hover:ring-2 hover:ring-[#e88b0c]/50 transition-all"
                              style={{ backgroundColor: count > 0 ? `rgba(30,42,74,${opacity * 0.4})` : undefined }}
                              onClick={() => count > 0 && openDealModal(loc, mo)}
                              title={count > 0 ? `${count} ventas` : undefined}
                            >
                              {count > 0 ? <span className="font-medium">{count}</span> : <span className="text-gray-200">—</span>}
                            </td>
                          )
                        })}
                        <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-gray-800">{locTotal}</td>
                      </tr>
                    )
                  })}
                  {/* Totals row */}
                  <tr className="bg-gray-50 font-semibold">
                    <td className="px-3 py-2.5 text-gray-700 sticky left-0 bg-gray-50 z-10 border-r border-gray-100">Total</td>
                    {MONTHS.map((_, mi) => {
                      const mo = String(mi + 1).padStart(2, '0')
                      const total = locations.reduce((s, loc) => {
                        const pMap = ventas[loc]?.[mo] ?? {}
                        return s + Object.values(pMap).reduce((a, b) => a + b, 0)
                      }, 0)
                      return <td key={mo} className="px-3 py-2.5 text-center tabular-nums text-gray-700">{total > 0 ? total : '—'}</td>
                    })}
                    <td className="px-3 py-2.5 text-right tabular-nums text-gray-800">
                      {locations.reduce((s, loc) => s + Object.values(ventas[loc] ?? {}).reduce((ss, pMap) => ss + Object.values(pMap).reduce((a, b) => a + b, 0), 0), 0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Pipeline pivot (simplified) */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Ventas por Pipeline</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200 sticky left-0 bg-gray-50 z-20 min-w-[140px]">Ubicación</th>
                    {pipelines.map((p) => (
                      <th key={p} scope="col" className="px-3 py-2.5 text-center font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200 whitespace-nowrap">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] ${PIPELINE_COLORS[p]?.bg ?? 'bg-gray-100'} ${PIPELINE_COLORS[p]?.text ?? 'text-gray-700'}`}>
                          {p}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {locations.map((loc) => (
                    <tr key={loc} className="hover:bg-blue-50/20 transition-colors">
                      <td className="px-3 py-2.5 font-medium text-gray-800 sticky left-0 bg-white z-10 border-r border-gray-100">{loc}</td>
                      {pipelines.map((pipe) => {
                        const count = MONTHS.reduce((s, _, mi) => {
                          const mo = String(mi + 1).padStart(2, '0')
                          return s + (ventas[loc]?.[mo]?.[pipe] ?? 0)
                        }, 0)
                        return (
                          <td key={pipe} className="px-3 py-2.5 text-center tabular-nums text-gray-600">
                            {count > 0 ? count : <span className="text-gray-200">—</span>}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 4: Leads heatmap */}
          <div className="bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden">
            <div className="px-5 py-3 border-b border-gray-100 bg-gray-50">
              <h2 className="text-sm font-semibold text-gray-700">Leads por Ubicación</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200 sticky left-0 bg-gray-50 z-20 min-w-[140px]">Ubicación</th>
                    {MONTHS.map((m) => (
                      <th key={m} scope="col" className="px-3 py-2.5 text-center font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">{m}</th>
                    ))}
                    <th scope="col" className="px-3 py-2.5 text-right font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {Object.keys(leadsByLoc).sort().map((loc) => {
                    const maxLeads = Math.max(...Object.values(leadsByLoc[loc] ?? {}), 1)
                    const locTotal = Object.values(leadsByLoc[loc] ?? {}).reduce((a, b) => a + b, 0)
                    return (
                      <tr key={loc} className="hover:bg-blue-50/20 transition-colors">
                        <td className="px-3 py-2.5 font-medium text-gray-800 sticky left-0 bg-white z-10 border-r border-gray-100">{loc}</td>
                        {MONTHS.map((_, mi) => {
                          const mo = String(mi + 1).padStart(2, '0')
                          const count = leadsByLoc[loc]?.[mo] ?? 0
                          const opacity = Math.min(count / maxLeads, 1)
                          return (
                            <td
                              key={mo}
                              className="px-3 py-2.5 text-center tabular-nums cursor-pointer hover:ring-2 hover:ring-[#e88b0c]/50 transition-all"
                              style={{ backgroundColor: count > 0 ? `rgba(59,130,246,${opacity * 0.5})` : undefined }}
                              onClick={() => count > 0 && openLeadModal(loc, mo)}
                            >
                              {count > 0 ? <span className="font-medium">{count}</span> : <span className="text-gray-200">—</span>}
                            </td>
                          )
                        })}
                        <td className="px-3 py-2.5 text-right tabular-nums font-semibold text-gray-800">{locTotal}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <DealModal
        open={dealModal.open}
        onClose={() => setDealModal((m) => ({ ...m, open: false }))}
        deals={dealModal.deals}
        title={dealModal.title}
      />
      <LeadModal
        open={leadModal.open}
        onClose={() => setLeadModal((m) => ({ ...m, open: false }))}
        leads={leadModal.leads}
        title={leadModal.title}
      />
    </div>
  )
}
