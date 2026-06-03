"use client"

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronUp, Download, Upload, Check, X, RefreshCw } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { ComunicadoBadge, RoleBadge } from '@/components/ui/status-badge'
import { SkeletonCard } from '@/components/ui/skeleton'
import { ErrorBanner } from '@/components/ui/error-banner'
import { EmptyState } from '@/components/ui/empty-state'
import { cn } from '@/lib/utils'
import type { ComunicadoRecord, VentaRow } from '@/lib/types'

interface AsalariadoRecord {
  email: string
  name: string
  role: string
  hireDate?: string
  monthlyTarget: number
  weightedScore: number
  comunicado: ComunicadoRecord
  monthlyBreakdown: VentaRow[]
}

interface AsalariadosData {
  month: string
  records: AsalariadoRecord[]
}

function AsalariadoCard({ record, userRole }: { record: AsalariadoRecord; userRole: string }) {
  const [expanded, setExpanded] = useState(false)
  const [savingCom, setSavingCom] = useState(false)
  const met = record.weightedScore >= record.monthlyTarget
  const pct = record.monthlyTarget > 0 ? Math.min((record.weightedScore / record.monthlyTarget) * 100, 100) : 0

  return (
    <div className={cn(
      'bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden',
    )}>
      <div
        className="p-4 cursor-pointer select-none"
        onClick={() => setExpanded((v) => !v)}
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onKeyDown={(e) => e.key === 'Enter' && setExpanded((v) => !v)}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-0.5">
              <h3 className="text-sm font-semibold text-gray-900">{record.name}</h3>
              <RoleBadge role={record.role} />
              <ComunicadoBadge status={record.comunicado.status} />
            </div>
            <p className="text-xs text-gray-400">{record.email}</p>
            {record.hireDate && <p className="text-xs text-gray-400">Ingresó: {record.hireDate}</p>}
          </div>

          <div className="flex-shrink-0 text-right">
            <p className="text-xs text-gray-500 mb-1">
              {record.weightedScore} / {record.monthlyTarget} meta
            </p>
            <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all duration-500', met ? 'bg-green-500' : 'bg-red-400')}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className={cn('text-xs font-semibold mt-0.5', met ? 'text-green-600' : 'text-red-500')}>
              {met ? '✓ Meta cumplida' : `Faltan ${record.monthlyTarget - record.weightedScore}`}
            </p>
          </div>

          <span className="text-gray-400 flex-shrink-0">
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </span>
        </div>

        {/* Admin comunicado controls */}
        {(userRole === 'admin' || userRole === 'supervisor') && (
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-gray-100">
            <span className="text-xs text-gray-500">Comunicado:</span>
            {(['none', 'comunicado1', 'comunicado2', 'terminacion'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={async (e) => {
                  e.stopPropagation()
                  setSavingCom(true)
                  try {
                    await fetch(`/api/asalariados/comunicado`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ email: record.email, status: s, month: record.comunicado.month }),
                    })
                  } catch {/* silent */}
                  finally { setSavingCom(false) }
                }}
                disabled={savingCom}
                className={cn(
                  'px-2 py-1 rounded text-xs font-medium border transition-colors',
                  record.comunicado.status === s
                    ? 'bg-[#1e2a4a] text-white border-[#1e2a4a]'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-[#1e2a4a]'
                )}
              >
                {s === 'none' ? 'Ninguno' : s === 'comunicado1' ? 'Com. 1' : s === 'comunicado2' ? 'Com. 2' : 'Terminación'}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Expanded: monthly breakdown */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-gray-100"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>
                    {['Mes', 'Solar', 'Roofing', 'Water', 'PPS', 'CDBG', 'Asistidas', 'Total'].map((h) => (
                      <th key={h} scope="col" className="px-3 py-2 text-left font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {record.monthlyBreakdown.map((row) => (
                    <tr key={row.month} className="hover:bg-blue-50/30">
                      <td className="px-3 py-2 tabular-nums text-gray-600">{row.month}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.solar}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.roofing}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.water}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.pps}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.cdbg}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{row.asistidas}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-semibold text-gray-800">{row.total}</td>
                    </tr>
                  ))}
                  {record.monthlyBreakdown.length === 0 && (
                    <tr><td colSpan={8} className="px-3 py-6 text-center text-gray-400">Sin datos de ventas</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function AsalariadosClient() {
  const now = new Date()
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const [month,   setMonth]   = useState(defaultMonth)
  const [data,    setData]    = useState<AsalariadosData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadMsg,  setUploadMsg]  = useState<string | null>(null)
  const [uploading,  setUploading]  = useState(false)
  const [userRole] = useState<'admin' | 'supervisor' | 'viewer'>('admin')
  const fileRef = useRef<HTMLInputElement>(null)

  async function fetchData() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/asalariados?month=${month}`)
      if (!res.ok) throw new Error('Error cargando datos de asalariados')
      setData(await res.json())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [month]) // eslint-disable-line react-hooks/exhaustive-deps

  async function exportExcel() {
    setExporting(true)
    try {
      const res = await fetch(`/api/asalariados/export?month=${month}`)
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `asalariados-${month}.xlsx`; a.click()
      URL.revokeObjectURL(url)
    } catch {/* silent */}
    finally { setExporting(false) }
  }

  async function uploadCsv() {
    if (!uploadFile) return
    setUploading(true)
    setUploadMsg(null)
    try {
      const fd = new FormData()
      fd.append('file', uploadFile)
      fd.append('month', month)
      const res = await fetch('/api/asalariados/upload', { method: 'POST', body: fd })
      const d = await res.json()
      setUploadMsg(res.ok ? `Cargado: ${d.rows ?? ''} filas` : d.error ?? 'Error')
    } catch { setUploadMsg('Error de red') }
    finally { setUploading(false) }
  }

  return (
    <div className="space-y-6 animate-[fade-in_.3s_ease-out]">
      <PageHeader
        title="Asalariados"
        subtitle="Metas mensuales, comunicados y desempeño"
        actions={
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#e88b0c]"
              aria-label="Seleccionar mes"
            />
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 text-sm text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Upload size={14} /> Subir CSV
            </button>
            <button
              type="button"
              onClick={exportExcel}
              disabled={exporting || !data}
              className="flex items-center gap-1.5 px-3 py-2 bg-[#1e2a4a] text-white text-sm rounded-lg hover:bg-[#2a3a63] disabled:opacity-50 transition-colors"
            >
              {exporting ? <RefreshCw size={14} className="animate-spin" /> : <Download size={14} />}
              Exportar Excel
            </button>
          </div>
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {/* Upload modal */}
      <AnimatePresence>
        {uploadOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40" onClick={() => setUploadOpen(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-0 flex items-center justify-center z-50 p-4"
              role="dialog" aria-modal="true" aria-label="Subir CSV">
              <div className="bg-white rounded-xl p-6 w-full max-w-md modal-shadow">
                <h2 className="text-base font-semibold text-gray-900 mb-4">Subir CSV de Ventas</h2>
                <input ref={fileRef} type="file" accept=".csv"
                  onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                  className="block w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-[#1e2a4a] file:text-white file:font-medium hover:file:bg-[#2a3a63] cursor-pointer mb-3" />
                {uploadMsg && <p className={cn('text-xs p-2 rounded mb-3', uploadMsg.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700')}>{uploadMsg}</p>}
                <div className="flex gap-2 justify-end">
                  <button type="button" onClick={() => setUploadOpen(false)}
                    className="px-3 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg hover:bg-gray-50">Cancelar</button>
                  <button type="button" onClick={uploadCsv} disabled={!uploadFile || uploading}
                    className="flex items-center gap-1.5 px-3 py-2 bg-[#1e2a4a] text-white text-sm rounded-lg hover:bg-[#2a3a63] disabled:opacity-50">
                    {uploading && <RefreshCw size={12} className="animate-spin" />}
                    Subir
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : !data || data.records.length === 0 ? (
        <EmptyState title="Sin asalariados" description="No hay asalariados registrados para este mes." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.records.map((record) => (
            <AsalariadoCard key={record.email} record={record} userRole={userRole} />
          ))}
        </div>
      )}
    </div>
  )
}
