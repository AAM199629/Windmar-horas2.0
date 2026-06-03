"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Clock, BarChart2, Users, Award, Dice5, MapPin, Upload,
  CheckCircle, XCircle, AlertCircle, RefreshCw, FileUp
} from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { cn } from '@/lib/utils'

interface HealthData {
  stip?: boolean
  redshift?: boolean
  redis?: boolean
  smartsheet?: boolean
  zoho?: boolean
  zohoFreshness?: number
  weeksLoaded?: number
  lastVentasUpload?: string
}

const QUICK_LINKS = [
  { href: '/horas',             label: 'Análisis de Horas',     icon: Clock,    desc: 'Turnos, ACO y nómina por empleado'         },
  { href: '/ventas',            label: 'Ventas',                 icon: BarChart2, desc: 'Comparativa de ventas por período'        },
  { href: '/canales/cambaceo',  label: 'Cambaceo',               icon: MapPin,   desc: 'Performance y completitud de canvassing'   },
  { href: '/canales/mall',      label: 'Mall / Home Depot',      icon: Award,    desc: 'Análisis de booths por ubicación y mes'    },
  { href: '/asalariados',       label: 'Asalariados',            icon: Users,    desc: 'Metas mensuales y comunicados'             },
  { href: '/bingo',             label: 'Bingo Challenge',        icon: Dice5,    desc: 'Retos completados y premios del mes'       },
]

const SERVICES = [
  { key: 'stip',       label: 'STIP'       },
  { key: 'redshift',   label: 'Redshift'   },
  { key: 'redis',      label: 'Redis'      },
  { key: 'smartsheet', label: 'Smartsheet' },
  { key: 'zoho',       label: 'Zoho CRM'  },
] as const

function StatusDot({ ok }: { ok?: boolean }) {
  if (ok == null) return <span className="w-2.5 h-2.5 rounded-full bg-gray-300 inline-block" />
  return ok
    ? <CheckCircle size={16} className="text-green-500" />
    : <XCircle    size={16} className="text-red-500"   />
}

export function HomeClient() {
  const [health, setHealth] = useState<HealthData>({})
  const [loading, setLoading] = useState(true)
  const [weekKey, setWeekKey] = useState('')
  const [weekKeyDetected, setWeekKeyDetected] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [file, setFile] = useState<File | null>(null)

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => { setHealth(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  function extractWeekKeyFromCSV(csvText: string): string | null {
    const lines = csvText.split('\n').filter(l => l.trim())
    if (lines.length < 2) return null
    const dates: Date[] = []
    for (const line of lines.slice(1)) {
      const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim())
      const dateStr = cols[7]
      if (!dateStr) continue
      const d = new Date(dateStr + 'T12:00:00')
      if (!isNaN(d.getTime())) dates.push(d)
    }
    if (dates.length === 0) return null
    const ms = dates.map(d => d.getTime())
    const min = new Date(Math.min(...ms))
    const max = new Date(Math.max(...ms))
    const fmt = (d: Date) => d.toISOString().slice(0, 10)
    return `${fmt(min)}_${fmt(max)}`
  }

  async function handleFileSelect(f: File) {
    setFile(f)
    setWeekKeyDetected(false)
    try {
      const text = await f.text()
      const detected = extractWeekKeyFromCSV(text)
      if (detected) {
        setWeekKey(detected)
        setWeekKeyDetected(true)
      }
    } catch {
      // If parsing fails, user can still enter manually
    }
  }

  async function handleUpload() {
    if (!file || !weekKey) return
    const formData = new FormData()
    formData.append('file', file)
    formData.append('weekKey', weekKey)
    setUploading(true)
    setUploadMsg(null)
    try {
      const res = await fetch('/api/upload', { method: 'POST', body: formData })
      const data = await res.json()
      setUploadMsg(res.ok ? `Cargado correctamente: ${data.rows ?? ''} filas.` : data.error ?? 'Error al cargar.')
    } catch {
      setUploadMsg('Error de red.')
    } finally {
      setUploading(false)
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFileSelect(f)
  }

  return (
    <div className="space-y-8 animate-[fade-in_.3s_ease-out]">
      <PageHeader
        title="Dashboard Principal"
        subtitle="Windmar Home Solutions — Puerto Rico"
      />

      {/* Data Status */}
      <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Estado del Sistema</h2>
          <button
            type="button"
            onClick={() => { setLoading(true); fetch('/api/health').then(r=>r.json()).then(d=>{setHealth(d);setLoading(false)}).catch(()=>setLoading(false)) }}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Actualizar estado"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Service tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
          {SERVICES.map(({ key, label }) => {
            const ok = health[key as keyof HealthData] as boolean | undefined
            return (
              <div key={key} className={cn(
                'flex flex-col items-center gap-1.5 p-3 rounded-lg border text-center',
                ok == null ? 'border-gray-200 bg-gray-50' :
                ok ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
              )}>
                <StatusDot ok={ok} />
                <span className="text-xs font-medium text-gray-600">{label}</span>
              </div>
            )
          })}
        </div>

        {/* Stats row */}
        <div className="flex flex-wrap gap-6 text-sm text-gray-600 border-t border-gray-100 pt-3">
          <span>
            <strong className="text-gray-800 tabular-nums">{health.weeksLoaded ?? '—'}</strong>
            {' '}semanas cargadas
          </span>
          <span>
            Último upload de ventas:{' '}
            <strong className="text-gray-800">{health.lastVentasUpload ?? 'Nunca'}</strong>
          </span>
          {health.zohoFreshness != null && (
            <span className={cn(
              'flex items-center gap-1',
              health.zohoFreshness < 5 ? 'text-green-600' :
              health.zohoFreshness < 30 ? 'text-yellow-600' : 'text-red-600'
            )}>
              <span className={cn(
                'w-2 h-2 rounded-full',
                health.zohoFreshness < 5 ? 'bg-green-500' :
                health.zohoFreshness < 30 ? 'bg-yellow-500' : 'bg-red-500'
              )} />
              Zoho actualizado hace {health.zohoFreshness} min
            </span>
          )}
        </div>
      </div>

      {/* Upload CSV */}
      <div className="bg-white rounded-xl border border-gray-200 card-shadow p-5">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
          Cargar CSV de Shifter
        </h2>
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Drop zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            className={cn(
              'flex-1 border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors',
              dragOver ? 'border-[#e88b0c] bg-amber-50' : 'border-gray-300 hover:border-gray-400 bg-gray-50',
            )}
            role="button"
            tabIndex={0}
            aria-label="Zona de carga de archivo CSV"
            onClick={() => document.getElementById('csv-input')?.click()}
            onKeyDown={(e) => e.key === 'Enter' && document.getElementById('csv-input')?.click()}
          >
            <FileUp size={28} className="text-gray-400" />
            <p className="text-sm text-gray-500">
              {file ? file.name : 'Arrastra el CSV aquí o haz clic para seleccionar'}
            </p>
            <input
              id="csv-input"
              type="file"
              accept=".csv"
              className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelect(f) }}
            />
          </div>

          {/* Controls */}
          <div className="flex flex-col gap-3 sm:w-56">
            <div>
              <label htmlFor="week-key" className="block text-xs font-medium text-gray-600 mb-1">
                Semana{weekKeyDetected && <span className="ml-1 text-green-600 font-normal">(detectada automáticamente)</span>}
              </label>
              <input
                id="week-key"
                type="text"
                value={weekKey}
                onChange={(e) => { setWeekKey(e.target.value); setWeekKeyDetected(false) }}
                placeholder="Selecciona el CSV para detectar"
                className={cn(
                  'w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-1',
                  weekKeyDetected
                    ? 'border-green-400 focus:border-green-500 focus:ring-green-200'
                    : 'border-gray-300 focus:border-[#e88b0c] focus:ring-[#e88b0c]'
                )}
              />
            </div>
            <button
              type="button"
              onClick={handleUpload}
              disabled={!file || !weekKey || uploading}
              className="px-4 py-2 bg-[#1e2a4a] text-white text-sm font-medium rounded-lg hover:bg-[#2a3a63] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              {uploading ? <RefreshCw size={14} className="animate-spin" /> : <Upload size={14} />}
              {uploading ? 'Cargando…' : 'Cargar CSV'}
            </button>
            {uploadMsg && (
              <p className={cn(
                'text-xs p-2 rounded',
                uploadMsg.includes('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'
              )}>
                {uploadMsg}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div>
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Acceso Rápido
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_LINKS.map(({ href, label, icon: Icon, desc }) => (
            <Link
              key={href}
              href={href}
              className="bg-white rounded-xl border border-gray-200 p-4 card-shadow hover:border-[#e88b0c]/40 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex items-start gap-3 group"
            >
              <span className="p-2 bg-[#1e2a4a]/10 rounded-lg text-[#1e2a4a] group-hover:bg-[#e88b0c]/15 group-hover:text-[#e88b0c] transition-colors">
                <Icon size={18} />
              </span>
              <div>
                <h3 className="text-sm font-semibold text-gray-800 group-hover:text-[#1e2a4a]">{label}</h3>
                <p className="text-xs text-gray-500 mt-0.5">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
