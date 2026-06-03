"use client"

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Download, ChevronUp, ChevronDown } from 'lucide-react'
import { PipelineBadge } from '@/components/ui/status-badge'
import { cn } from '@/lib/utils'
import type { MallBoothDealDetail } from '@/lib/types'

type SortKey = keyof Pick<MallBoothDealDetail, 'closingDate' | 'pipeline' | 'salesRep'>
type SortDir = 'asc' | 'desc'

interface DealModalProps {
  open: boolean
  onClose: () => void
  deals: MallBoothDealDetail[]
  title: string
}

export function DealModal({ open, onClose, deals, title }: DealModalProps) {
  const [sortKey, setSortKey]   = useState<SortKey>('closingDate')
  const [sortDir, setSortDir]   = useState<SortDir>('desc')
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => { if (open) closeRef.current?.focus() }, [open])

  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const sorted = [...deals].sort((a, b) => {
    const av = a[sortKey] ?? ''
    const bv = b[sortKey] ?? ''
    return sortDir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av))
  })

  function exportCsv() {
    const headers = ['Fecha', 'Deal', 'Pipeline', 'Vendedor', 'Cancelada']
    const rows = sorted.map((d) => [d.closingDate, d.dealName ?? d.dealId, d.pipeline, d.salesRep, d.isCancelled ? 'Sí' : 'No'])
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = `deals-${title}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-40"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed right-0 top-0 bottom-0 w-full sm:max-w-2xl bg-white z-50 flex flex-col modal-shadow"
            role="dialog"
            aria-modal="true"
            aria-label={title}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">{title}</h2>
              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            {/* Table */}
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    {([
                      { key: 'closingDate', label: 'Fecha' },
                      { key: null, label: 'Deal' },
                      { key: 'pipeline', label: 'Pipeline' },
                      { key: 'salesRep', label: 'Vendedor' },
                      { key: null, label: 'Estado' },
                    ] as { key: SortKey | null; label: string }[]).map(({ key, label }) => (
                      <th
                        key={label}
                        scope="col"
                        onClick={() => key && toggleSort(key)}
                        className={cn(
                          'px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200',
                          key && 'cursor-pointer hover:text-gray-700 select-none',
                        )}
                      >
                        <span className="flex items-center gap-1">
                          {label}
                          {key && sortKey === key && (
                            sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />
                          )}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sorted.map((d) => (
                    <tr key={d.dealId} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-4 py-2.5 text-xs tabular-nums text-gray-500">{d.closingDate}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-800 max-w-[180px] truncate">{d.dealName ?? d.dealId}</td>
                      <td className="px-4 py-2.5"><PipelineBadge pipeline={d.pipeline} /></td>
                      <td className="px-4 py-2.5 text-sm text-gray-600">{d.salesRep}</td>
                      <td className="px-4 py-2.5">
                        <span className={cn(
                          'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
                          d.isCancelled ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700',
                        )}>
                          {d.isCancelled ? 'Cancelada' : 'Activa'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {sorted.length === 0 && (
                    <tr><td colSpan={5} className="px-4 py-10 text-center text-gray-400">Sin deals</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-gray-200 flex items-center justify-between">
              <span className="text-xs text-gray-400">{sorted.length} deals</span>
              <button
                type="button"
                onClick={exportCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1e2a4a] text-white rounded-lg hover:bg-[#2a3a63] transition-colors"
              >
                <Download size={12} />
                Exportar CSV
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
