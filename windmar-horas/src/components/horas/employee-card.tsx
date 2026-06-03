"use client"

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { cn, formatHours } from '@/lib/utils'
import { StatusBadge, RoleBadge, CanalBadge } from '@/components/ui/status-badge'
import type { EmployeeSummary, DayShiftSummary } from '@/lib/types'

const DAY_LABELS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']

interface DayCircleProps {
  day: DayShiftSummary | undefined
  label: string
}

function DayCircle({ day, label }: DayCircleProps) {
  const [tooltip, setTooltip] = useState(false)

  const colors = !day
    ? 'bg-gray-100 text-gray-400'
    : day.shiftStatus === 'Completed'
      ? 'bg-green-500 text-white'
      : day.shiftStatus === 'Missed'
        ? 'bg-red-400 text-white'
        : day.shiftStatus === 'Upcoming'
          ? 'bg-blue-400 text-white'
          : 'bg-gray-200 text-gray-500'

  return (
    <div className="relative" onMouseEnter={() => setTooltip(true)} onMouseLeave={() => setTooltip(false)}>
      <div
        className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold cursor-default', colors)}
        aria-label={day ? `${label}: ${day.shiftStatus}` : `${label}: Sin turno`}
      >
        {label}
      </div>
      {tooltip && day && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-20 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap shadow-lg">
          <p className="font-medium">{day.date}</p>
          <p>{day.shiftType}</p>
          <p>{day.shiftStatus} · {formatHours(day.hours)}</p>
          {day.autoClockedOut && <p className="text-yellow-300">Auto Clock-Out</p>}
        </div>
      )}
    </div>
  )
}

interface EmployeeCardProps {
  employee: EmployeeSummary
  weekDates: string[]  // array of 7 YYYY-MM-DD strings for the week
  role?: string
  supervisor?: string
}

export function EmployeeCard({ employee, weekDates, role, supervisor }: EmployeeCardProps) {
  const [expanded, setExpanded] = useState(false)

  const metHours = employee.horasConACO >= 24.5
  const isNomina = role?.startsWith('Empleado')

  // Map days by date
  const dayMap = new Map(employee.days.map((d) => [d.date, d]))

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-gray-200 card-shadow overflow-hidden',
        isNomina && 'border-l-4',
        isNomina && metHours ? 'border-l-green-400' : isNomina ? 'border-l-red-400' : '',
      )}
    >
      {/* Collapsed header */}
      <div
        className="p-4 cursor-pointer select-none"
        onClick={() => setExpanded((v) => !v)}
        role="button"
        aria-expanded={expanded}
        aria-label={`${employee.name} — detalles de turno`}
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setExpanded((v) => !v)}
      >
        <div className="flex items-start justify-between gap-4">
          {/* Left: info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-semibold text-gray-900 truncate">{employee.name}</h3>
              {role && <RoleBadge role={role} />}
            </div>
            <p className="text-xs text-gray-400 mt-0.5 truncate">{employee.email}</p>
            {supervisor && (
              <p className="text-xs text-gray-400">Supervisor: {supervisor}</p>
            )}
          </div>

          {/* Center: hours */}
          <div className="flex gap-4 text-center flex-shrink-0">
            <div>
              <p className="text-xs text-gray-500">Sin ACO</p>
              <p className="text-sm font-bold text-gray-800 tabular-nums">{formatHours(employee.horasSinACO)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Con ACO</p>
              <p className={cn('text-sm font-bold tabular-nums', metHours ? 'text-green-600' : 'text-red-500')}>
                {formatHours(employee.horasConACO)}
              </p>
            </div>
          </div>

          {/* Right: days + chevron */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="hidden sm:flex items-center gap-1">
              {weekDates.map((date, i) => (
                <DayCircle key={date} day={dayMap.get(date)} label={DAY_LABELS[i]} />
              ))}
            </div>
            <span className="text-gray-400">
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </span>
          </div>
        </div>

        {/* Mobile day strip */}
        <div className="sm:hidden flex items-center gap-1 mt-3">
          {weekDates.map((date, i) => (
            <DayCircle key={date} day={dayMap.get(date)} label={DAY_LABELS[i]} />
          ))}
        </div>
      </div>

      {/* Expanded: shift table */}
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
              <table className="w-full text-xs border-collapse">
                <thead className="bg-gray-50">
                  <tr>
                    {['Fecha', 'Tipo', 'Canal', 'Estado', 'Horas', 'Ubicación', 'ACO'].map((h) => (
                      <th key={h} scope="col" className="px-3 py-2 text-left font-semibold text-gray-500 uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {employee.days.map((day, i) => (
                    <tr key={i} className="hover:bg-blue-50/50 transition-colors">
                      <td className="px-3 py-2 text-gray-700 tabular-nums">{day.date}</td>
                      <td className="px-3 py-2 text-gray-600">{day.shiftType}</td>
                      <td className="px-3 py-2"><CanalBadge canal={day.canal} /></td>
                      <td className="px-3 py-2"><StatusBadge status={day.shiftStatus} /></td>
                      <td className="px-3 py-2 text-gray-700 tabular-nums text-right font-medium">{formatHours(day.hours)}</td>
                      <td className="px-3 py-2 text-gray-500 max-w-[140px] truncate">{day.location}</td>
                      <td className="px-3 py-2 text-center">
                        {day.autoClockedOut
                          ? <span className="text-yellow-600 font-semibold">Sí</span>
                          : <span className="text-gray-300">—</span>}
                      </td>
                    </tr>
                  ))}
                  {employee.days.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-3 py-6 text-center text-gray-400">
                        Sin turnos en este período
                      </td>
                    </tr>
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
