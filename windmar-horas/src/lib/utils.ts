import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatHours(value: number): string {
  const h = Math.floor(value)
  const m = Math.round((value - h) * 60)
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`
}

export function deltaColor(value: number): string {
  if (value > 0) return 'text-success'
  if (value < 0) return 'text-danger'
  return 'text-gray-500'
}

export function deltaBgColor(value: number): string {
  if (value > 0) return 'bg-success-light text-success-dark'
  if (value < 0) return 'bg-danger-light text-danger-dark'
  return 'bg-gray-100 text-gray-600'
}
