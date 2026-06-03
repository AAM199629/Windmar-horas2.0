"use client"

import { cn } from '@/lib/utils'
import { STATUS_COLORS, COMUNICADO_COLORS } from '@/lib/design-tokens'
import type { ComunicadoStatus } from '@/lib/types'

type ShiftStatus = 'Completed' | 'Missed' | 'Upcoming'

interface StatusBadgeProps {
  status: ShiftStatus | string
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const known = STATUS_COLORS[status as ShiftStatus]
  const colors = known ?? { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium',
        colors.bg,
        colors.text,
        className,
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', colors.dot)} />
      {status}
    </span>
  )
}

interface ComunicadoBadgeProps {
  status: ComunicadoStatus
  className?: string
}

export function ComunicadoBadge({ status, className }: ComunicadoBadgeProps) {
  const colors = COMUNICADO_COLORS[status]

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
        colors.bg,
        colors.text,
        className,
      )}
    >
      {colors.label}
    </span>
  )
}

interface RoleBadgeProps {
  role: string
  className?: string
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const colorMap: Record<string, string> = {
    'Empleado - Consultor': 'bg-blue-100 text-blue-800',
    'Empleado - Lider':     'bg-purple-100 text-purple-800',
    'Empleado - Gerente':   'bg-indigo-100 text-indigo-800',
    'Promotor':             'bg-green-100 text-green-800',
    'Full Commission':      'bg-orange-100 text-orange-800',
    'admin':                'bg-red-100 text-red-800',
    'supervisor':           'bg-yellow-100 text-yellow-800',
    'viewer':               'bg-gray-100 text-gray-600',
  }
  const colors = colorMap[role] ?? 'bg-gray-100 text-gray-600'

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium',
        colors,
        className,
      )}
    >
      {role}
    </span>
  )
}

interface PipelineBadgeProps {
  pipeline: string
  className?: string
}

export function PipelineBadge({ pipeline, className }: PipelineBadgeProps) {
  const colorMap: Record<string, string> = {
    'Residential Solar': 'bg-amber-100 text-amber-800',
    'Commercial Solar':  'bg-orange-100 text-orange-800',
    'Roofing':           'bg-red-100 text-red-800',
    'PPS':               'bg-green-100 text-green-800',
    'Water Products':    'bg-blue-100 text-blue-800',
  }
  const colors = colorMap[pipeline] ?? 'bg-gray-100 text-gray-600'

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
        colors,
        className,
      )}
    >
      {pipeline}
    </span>
  )
}

interface CanalBadgeProps {
  canal: string
  className?: string
}

export function CanalBadge({ canal, className }: CanalBadgeProps) {
  const colorMap: Record<string, string> = {
    cambaceo:      'bg-amber-100 text-amber-800',
    mall:          'bg-blue-100 text-blue-800',
    independiente: 'bg-purple-100 text-purple-800',
    excluded:      'bg-gray-100 text-gray-500',
  }
  const labelMap: Record<string, string> = {
    cambaceo:      'Cambaceo',
    mall:          'Mall / HD',
    independiente: 'Independiente',
    excluded:      'Excluido',
  }
  const colors = colorMap[canal] ?? 'bg-gray-100 text-gray-600'
  const label  = labelMap[canal] ?? canal

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
        colors,
        className,
      )}
    >
      {label}
    </span>
  )
}
