"use client"

import { AlertCircle, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ErrorBannerProps {
  message?: string
  onRetry?: () => void
  className?: string
}

export function ErrorBanner({
  message = 'Ocurrió un error al cargar los datos.',
  onRetry,
  className,
}: ErrorBannerProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-700',
        className,
      )}
      role="alert"
    >
      <AlertCircle size={18} className="flex-shrink-0" />
      <span className="text-sm flex-1">{message}</span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-900 transition-colors"
          aria-label="Reintentar"
        >
          <RefreshCw size={14} />
          Reintentar
        </button>
      )}
    </div>
  )
}
