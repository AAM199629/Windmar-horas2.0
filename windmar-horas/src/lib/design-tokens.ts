export const CANAL_COLORS = {
  cambaceo: {
    bg: 'bg-amber-500',
    text: 'text-amber-600',
    light: 'bg-amber-50',
    border: 'border-amber-400',
  },
  mall: {
    bg: 'bg-blue-500',
    text: 'text-blue-600',
    light: 'bg-blue-50',
    border: 'border-blue-400',
  },
  independiente: {
    bg: 'bg-purple-500',
    text: 'text-purple-600',
    light: 'bg-purple-50',
    border: 'border-purple-400',
  },
  excluded: {
    bg: 'bg-gray-400',
    text: 'text-gray-500',
    light: 'bg-gray-50',
    border: 'border-gray-300',
  },
} as const

export const PIPELINE_COLORS: Record<string, { hex: string; tailwind: string; bg: string; text: string }> = {
  'Residential Solar': { hex: '#f59e0b', tailwind: 'amber',  bg: 'bg-amber-100',  text: 'text-amber-800'  },
  'Commercial Solar':  { hex: '#f97316', tailwind: 'orange', bg: 'bg-orange-100', text: 'text-orange-800' },
  'Roofing':           { hex: '#ef4444', tailwind: 'red',    bg: 'bg-red-100',    text: 'text-red-800'    },
  'PPS':               { hex: '#22c55e', tailwind: 'green',  bg: 'bg-green-100',  text: 'text-green-800'  },
  'Water Products':    { hex: '#3b82f6', tailwind: 'blue',   bg: 'bg-blue-100',   text: 'text-blue-800'   },
}

export const ROLE_COLORS: Record<string, string> = {
  'Empleado - Consultor': 'bg-blue-100 text-blue-800',
  'Empleado - Lider':     'bg-purple-100 text-purple-800',
  'Empleado - Gerente':   'bg-indigo-100 text-indigo-800',
  'Promotor':             'bg-green-100 text-green-800',
  'Full Commission':      'bg-orange-100 text-orange-800',
}

export const STATUS_COLORS = {
  Completed: { bg: 'bg-green-100',  text: 'text-green-700',  dot: 'bg-green-500'  },
  Missed:    { bg: 'bg-red-100',    text: 'text-red-700',    dot: 'bg-red-500'    },
  Upcoming:  { bg: 'bg-blue-100',   text: 'text-blue-700',   dot: 'bg-blue-500'   },
} as const

export const COMUNICADO_COLORS = {
  none:         { bg: 'bg-gray-100',   text: 'text-gray-600',   label: 'Sin comunicado' },
  comunicado1:  { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Comunicado 1'   },
  comunicado2:  { bg: 'bg-orange-100', text: 'text-orange-800', label: 'Comunicado 2'   },
  terminacion:  { bg: 'bg-red-100',    text: 'text-red-800',    label: 'Terminación'    },
} as const

export const KPI_COLOR_CLASSES = {
  blue:   { icon: 'bg-blue-100 text-blue-600',   accent: 'border-blue-500',   badge: 'bg-blue-50 text-blue-700'   },
  green:  { icon: 'bg-green-100 text-green-600', accent: 'border-green-500',  badge: 'bg-green-50 text-green-700' },
  orange: { icon: 'bg-amber-100 text-amber-600', accent: 'border-amber-500',  badge: 'bg-amber-50 text-amber-700' },
  red:    { icon: 'bg-red-100 text-red-600',     accent: 'border-red-500',    badge: 'bg-red-50 text-red-700'     },
  purple: { icon: 'bg-purple-100 text-purple-600', accent: 'border-purple-500', badge: 'bg-purple-50 text-purple-700' },
} as const

export const CHART_COLORS = [
  '#1e2a4a', '#e88b0c', '#3b82f6', '#22c55e', '#ef4444',
  '#8b5cf6', '#06b6d4', '#f59e0b', '#ec4899', '#84cc16',
]
