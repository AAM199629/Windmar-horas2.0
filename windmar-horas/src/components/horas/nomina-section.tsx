"use client"

import { useState } from 'react'
import { Check, X, Download, RefreshCw } from 'lucide-react'
import { cn, formatHours } from '@/lib/utils'
import type { NominaEntry } from '@/lib/types'

interface NominaSectionProps {
  weekKey: string
  entries: NominaEntry[]
}

export function NominaSection({ weekKey, entries: initialEntries }: NominaSectionProps) {
  const [entries, setEntries] = useState<NominaEntry[]>(initialEntries)
  const [saving, setSaving] = useState<string | null>(null)
  const [saveMsg, setSaveMsg] = useState<Record<string, string>>({})
  const [exporting, setExporting] = useState(false)

  function update(email: string, field: keyof NominaEntry, value: unknown) {
    setEntries((prev) =>
      prev.map((e) => e.email === email ? { ...e, [field]: value } : e)
    )
  }

  async function saveRow(entry: NominaEntry) {
    setSaving(entry.email)
    try {
      const res = await fetch(`/api/nomina/${weekKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: [entry] }),
      })
      if (res.ok) {
        setSaveMsg((m) => ({ ...m, [entry.email]: '✓ Guardado' }))
      } else {
        const d = await res.json()
        setSaveMsg((m) => ({ ...m, [entry.email]: d.error ?? 'Error' }))
      }
    } catch {
      setSaveMsg((m) => ({ ...m, [entry.email]: 'Error de red' }))
    } finally {
      setSaving(null)
      setTimeout(() => setSaveMsg((m) => { const n = { ...m }; delete n[entry.email]; return n }), 3000)
    }
  }

  async function exportExcel() {
    setExporting(true)
    try {
      const res = await fetch(`/api/nomina/${weekKey}/export`)
      if (!res.ok) throw new Error('Export failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `nomina-${weekKey}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      // silent
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 bg-gray-50">
        <h2 className="text-sm font-semibold text-gray-700">Nómina — {weekKey}</h2>
        <button
          type="button"
          onClick={exportExcel}
          disabled={exporting}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1e2a4a] text-white rounded-lg hover:bg-[#2a3a63] disabled:opacity-50 transition-colors"
        >
          {exporting ? <RefreshCw size={12} className="animate-spin" /> : <Download size={12} />}
          Exportar Nómina Excel
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-gray-50">
            <tr>
              {['Nombre', 'Rol', 'Hrs sin ACO', 'Hrs con ACO', 'Cumplió', 'Hrs Sick', 'Hrs Vacac.', 'Comentarios', ''].map((h) => (
                <th key={h} scope="col" className="px-3 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {entries.map((entry) => {
              const met = entry.metHoursOverride ?? entry.metHoursAuto
              return (
                <tr key={entry.email} className="hover:bg-blue-50/30 transition-colors">
                  <td className="px-3 py-2 font-medium text-gray-800 whitespace-nowrap">{entry.name}</td>
                  <td className="px-3 py-2 text-gray-500 whitespace-nowrap">{entry.salesRole}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-medium text-gray-700">{formatHours(entry.horasSinACO)}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-medium text-gray-700">{formatHours(entry.horasConACO)}</td>

                  {/* Cumplió toggle */}
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => update(entry.email, 'metHoursOverride', !met)}
                      className={cn(
                        'w-8 h-8 rounded-full flex items-center justify-center transition-colors mx-auto',
                        met ? 'bg-green-100 text-green-600 hover:bg-green-200' : 'bg-red-100 text-red-600 hover:bg-red-200',
                      )}
                      aria-label={met ? 'Marcar como no cumplió' : 'Marcar como cumplió'}
                    >
                      {met ? <Check size={14} /> : <X size={14} />}
                    </button>
                  </td>

                  {/* Sick hours */}
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={entry.sickHours ?? 0}
                      onChange={(e) => update(entry.email, 'sickHours', parseFloat(e.target.value) || 0)}
                      className="w-16 px-2 py-1 border border-gray-200 rounded text-center tabular-nums focus:outline-none focus:border-[#e88b0c]"
                    />
                  </td>

                  {/* Vacation hours */}
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={entry.vacationHours ?? 0}
                      onChange={(e) => update(entry.email, 'vacationHours', parseFloat(e.target.value) || 0)}
                      className="w-16 px-2 py-1 border border-gray-200 rounded text-center tabular-nums focus:outline-none focus:border-[#e88b0c]"
                    />
                  </td>

                  {/* Comentarios */}
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={entry.comentarios ?? ''}
                      onChange={(e) => update(entry.email, 'comentarios', e.target.value)}
                      placeholder="Notas…"
                      className="w-36 px-2 py-1 border border-gray-200 rounded text-xs focus:outline-none focus:border-[#e88b0c]"
                    />
                  </td>

                  {/* Save button */}
                  <td className="px-3 py-2 whitespace-nowrap">
                    {saveMsg[entry.email] ? (
                      <span className={cn('text-xs', saveMsg[entry.email].startsWith('✓') ? 'text-green-600' : 'text-red-500')}>
                        {saveMsg[entry.email]}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => saveRow(entry)}
                        disabled={saving === entry.email}
                        className="px-3 py-1.5 bg-[#1e2a4a] text-white text-xs rounded-lg hover:bg-[#2a3a63] disabled:opacity-50 transition-colors flex items-center gap-1"
                      >
                        {saving === entry.email && <RefreshCw size={10} className="animate-spin" />}
                        Guardar
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
            {entries.length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-gray-400">
                  No hay entradas de nómina para esta semana.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
