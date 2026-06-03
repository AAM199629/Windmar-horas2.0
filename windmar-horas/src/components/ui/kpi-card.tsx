"use client"

import { type LucideIcon } from 'lucide-react'
import { AreaChart, Area, ResponsiveContainer } from 'recharts'
import { cn } from '@/lib/utils'
import { KPI_COLOR_CLASSES } from '@/lib/design-tokens'

type KpiColor = 'blue' | 'green' | 'orange' | 'red' | 'purple'

interface KpiCardProps {
  label: string
  value: string | number
  icon: LucideIcon
  trend?: number | null
  color?: KpiColor
  sparklineData?: number[]
  subtitle?: string
  className?: string
}

export function KpiCard({
  label,
  value,
  icon: Icon,
  trend,
  color = 'blue',
  sparklineData,
  subtitle,
  className,
}: KpiCardProps) {
  const colors = KPI_COLOR_CLASSES[color]

  const trendPositive = trend != null && trend > 0
  const trendNegative = trend != null && trend < 0

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-gray-200 p-5 card-shadow',
        'border-l-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
        colors.accent,
        className,
      )}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-sm font-medium text-gray-500 leading-tight">{label}</span>
        <span className={cn('p-2 rounded-full flex-shrink-0', colors.icon)}>
          <Icon size={16} strokeWidth={2} />
        </span>
      </div>

      <div className="mb-1">
        <span className="text-2xl font-bold text-gray-900 tabular-nums leading-none">
          {value}
        </span>
      </div>

      {trend != null && (
        <span
          className={cn(
            'inline-flex items-center gap-0.5 text-xs font-medium px-1.5 py-0.5 rounded',
            trendPositive && 'bg-green-50 text-green-700',
            trendNegative && 'bg-red-50 text-red-700',
            !trendPositive && !trendNegative && 'bg-gray-100 text-gray-600',
          )}
        >
          {trendPositive ? '↑' : trendNegative ? '↓' : '→'}
          {Math.abs(trend).toFixed(1)}%
        </span>
      )}

      {subtitle && (
        <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
      )}

      {sparklineData && sparklineData.length > 1 && (
        <div className="mt-3 -mx-1">
          <ResponsiveContainer width="100%" height={48}>
            <AreaChart
              data={sparklineData.map((v, i) => ({ v, i }))}
              margin={{ top: 2, right: 2, left: 2, bottom: 2 }}
            >
              <defs>
                <linearGradient id={`sg-${color}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={getHex(color)} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={getHex(color)} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="v"
                stroke={getHex(color)}
                strokeWidth={1.5}
                fill={`url(#sg-${color})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

function getHex(color: KpiColor): string {
  const map: Record<KpiColor, string> = {
    blue:   '#3b82f6',
    green:  '#22c55e',
    orange: '#f59e0b',
    red:    '#ef4444',
    purple: '#8b5cf6',
  }
  return map[color]
}
