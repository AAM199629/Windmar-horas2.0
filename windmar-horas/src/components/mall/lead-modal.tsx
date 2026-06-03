"use client"

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Download } from 'lucide-react'
import type { MallBoothLeadDetail } from '@/lib/types'

interface LeadModalProps {
  open: boolean
  onClose: () => void
  leads: MallBoothLeadDetail[]
  title: string
}

export function LeadModal({ open, onClose, leads, title }: LeadModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => { if (open) closeRef.current?.focus() }, [open])
  useEffect(() => {
    if (!open) return
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  function exportCsv() {
    const headers = ['Fecha', 'Lead', 'Propietario', 'Ubicación']
    const rows = leads.map((l) => [l.createdDate, l.leadName ?? l.leadId, l.leadOwner, l.location])
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = `leads-${title}.csv`; a.click()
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
            className="fixed right-0 top-0 bottom-0 w-full sm:max-w-xl bg-white z-50 flex flex-col modal-shadow"
            role="dialog" aria-modal="true" aria-label={title}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">{title}</h2>
              <button ref={closeRef} type="button" onClick={onClose}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 sticky top-0 z-10">
                  <tr>
                    {['Fecha', 'Lead', 'Propietario', 'Ubicación'].map((h) => (
                      <th key={h} scope="col" className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-200">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {leads.map((l) => (
                    <tr key={l.leadId} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-4 py-2.5 text-xs tabular-nums text-gray-500">{l.createdDate}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-800">{l.leadName ?? l.leadId}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-600">{l.leadOwner}</td>
                      <td className="px-4 py-2.5 text-sm text-gray-600">{l.location}</td>
                    </tr>
                  ))}
                  {leads.length === 0 && (
                    <tr><td colSpan={4} className="px-4 py-10 text-center text-gray-400">Sin leads</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-5 py-3 border-t border-gray-200 flex items-center justify-between">
              <span className="text-xs text-gray-400">{leads.length} leads</span>
              <button type="button" onClick={exportCsv}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1e2a4a] text-white rounded-lg hover:bg-[#2a3a63] transition-colors">
                <Download size={12} /> Exportar CSV
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
