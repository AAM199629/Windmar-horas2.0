"use client"

import { cn } from '@/lib/utils'

interface Column<T> {
  key: string
  header: string
  render?: (row: T) => React.ReactNode
  numeric?: boolean
  className?: string
  headerClassName?: string
  sortable?: boolean
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  onRowClick?: (row: T) => void
  rowKey?: (row: T, index: number) => string
  caption?: string
  className?: string
  emptyMessage?: string
  stickyHeader?: boolean
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  onRowClick,
  rowKey,
  caption,
  className,
  emptyMessage = 'No hay datos disponibles.',
  stickyHeader = false,
}: DataTableProps<T>) {
  return (
    <div className={cn('overflow-x-auto rounded-xl border border-gray-200 card-shadow', className)}>
      <table className="w-full text-sm border-collapse">
        {caption && (
          <caption className="sr-only">{caption}</caption>
        )}
        <thead className={cn('bg-gray-50 text-gray-600', stickyHeader && 'sticky top-0 z-10')}>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn(
                  'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide border-b border-gray-200',
                  col.numeric && 'text-right',
                  col.headerClassName,
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-10 text-center text-sm text-gray-400"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, ri) => (
              <tr
                key={rowKey ? rowKey(row, ri) : ri}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'even:bg-gray-50 hover:bg-blue-50 transition-colors',
                  onRowClick && 'cursor-pointer',
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-4 py-3 text-gray-700',
                      col.numeric && 'text-right tabular-nums font-medium',
                      col.className,
                    )}
                  >
                    {col.render ? col.render(row) : String(row[col.key] ?? '')}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
