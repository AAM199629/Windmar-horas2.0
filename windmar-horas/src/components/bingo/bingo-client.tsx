"use client"

import { useState, useEffect } from 'react'
import { Star, Check, Trophy, ChevronDown } from 'lucide-react'
import { PageHeader } from '@/components/ui/page-header'
import { SkeletonChart, SkeletonCard } from '@/components/ui/skeleton'
import { ErrorBanner } from '@/components/ui/error-banner'
import { EmptyState } from '@/components/ui/empty-state'
import { cn } from '@/lib/utils'
import type { BingoPlayer } from '@/lib/types'
import { BINGO_CHALLENGES } from '@/lib/constants'

interface BingoResponse {
  players: BingoPlayer[]
  month: string
}

function ChallengeCell({ challenge, index }: { challenge: { description: string; completed: boolean; id: number }; index: number }) {
  const isCenter = index === 12 // 5×5 center = index 12
  if (isCenter) {
    return (
      <div className="bg-[#f5a623] text-white rounded-xl shadow-md flex flex-col items-center justify-center gap-1 p-2 aspect-square">
        <Star size={18} fill="white" />
        <span className="text-[10px] font-bold text-center leading-tight">FREE</span>
      </div>
    )
  }

  return (
    <div className={cn(
      'rounded-xl shadow-sm flex flex-col items-center justify-center gap-1 p-2 aspect-square relative transition-all duration-200',
      challenge.completed
        ? 'bg-green-500 text-white shadow-md'
        : 'bg-gray-100 text-gray-400 hover:bg-gray-200',
    )}>
      {challenge.completed && (
        <div className="absolute top-1 right-1">
          <Check size={12} strokeWidth={3} />
        </div>
      )}
      <span className="text-[9px] leading-tight text-center font-medium line-clamp-4">
        {challenge.description}
      </span>
    </div>
  )
}

function PlayerCard({ player, rank }: { player: BingoPlayer; rank: number }) {
  const completed = player.challenges.filter((c) => c.completed || c.id === 0).length
  const total = 25
  const pct = (completed / total) * 100

  const initials = player.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()

  return (
    <div className={cn(
      'bg-white rounded-xl border border-gray-200 card-shadow p-4 transition-all duration-200',
      player.boardCompleted && 'ring-2 ring-[#f5a623] shadow-lg',
    )}>
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className={cn(
          'w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0',
          rank === 1 ? 'bg-[#f5a623]' : rank === 2 ? 'bg-gray-400' : rank === 3 ? 'bg-amber-700' : 'bg-[#1e2a4a]',
        )}>
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-gray-900 truncate">{player.name}</h3>
            {player.boardCompleted && <Trophy size={14} className="text-[#f5a623] flex-shrink-0" />}
          </div>
          <p className="text-xs text-gray-400 truncate">{player.email}</p>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-sm font-bold text-green-600 tabular-nums">
            {player.prize > 0 ? `$${player.prize.toLocaleString()}` : '—'}
          </p>
          <p className="text-xs text-gray-400">premio</p>
        </div>
      </div>

      {/* Progress */}
      <div className="mt-3">
        <div className="flex justify-between items-center mb-1">
          <span className="text-xs text-gray-500">{completed}/{total} completados</span>
          <span className="text-xs font-medium text-gray-700 tabular-nums">{pct.toFixed(0)}%</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-500', pct >= 100 ? 'bg-[#f5a623]' : pct >= 50 ? 'bg-green-500' : 'bg-blue-400')}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Lines badge */}
      {player.linesCompleted > 0 && (
        <div className="mt-2 flex items-center gap-1">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full text-xs font-medium">
            {player.linesCompleted} línea{player.linesCompleted !== 1 ? 's' : ''} completada{player.linesCompleted !== 1 ? 's' : ''}
          </span>
        </div>
      )}
    </div>
  )
}

export function BingoClient() {
  const now = new Date()
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const [month,   setMonth]   = useState(defaultMonth)
  const [data,    setData]    = useState<BingoResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const [selected, setSelected] = useState<BingoPlayer | null>(null)

  async function fetchData() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/bingo?month=${month}`)
      if (!res.ok) throw new Error('Error cargando bingo')
      setData(await res.json())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Error desconocido')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [month]) // eslint-disable-line react-hooks/exhaustive-deps

  // Select first player by default
  useEffect(() => {
    if (data?.players?.length && !selected) setSelected(data.players[0])
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  const boardChallenges = selected ? BINGO_CHALLENGES.map((desc, i) => ({
    id: i,
    description: desc,
    completed: selected.challenges[i]?.completed ?? false,
  })) : []

  return (
    <div className="space-y-8 animate-[fade-in_.3s_ease-out]">
      <PageHeader
        title="Bingo Challenge"
        subtitle="Retos mensuales y premios de la fuerza de ventas"
        actions={
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-[#e88b0c]"
            aria-label="Seleccionar mes"
          />
        }
      />

      {error && <ErrorBanner message={error} onRetry={fetchData} />}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonChart height={400} />
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} />)}</div>
        </div>
      ) : !data || data.players.length === 0 ? (
        <EmptyState title="Sin datos de bingo" description="No hay participantes registrados para este mes." />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Board */}
          <div className="space-y-4">
            {/* Player selector */}
            <div className="relative">
              <select
                value={selected?.email ?? ''}
                onChange={(e) => setSelected(data.players.find((p) => p.email === e.target.value) ?? null)}
                className="w-full appearance-none pl-4 pr-10 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:border-[#e88b0c] bg-white font-medium text-gray-800"
                aria-label="Seleccionar jugador"
              >
                {data.players.map((p) => (
                  <option key={p.email} value={p.email}>{p.name}</option>
                ))}
              </select>
              <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>

            {/* 5×5 grid */}
            <div className="bg-white rounded-xl border border-gray-200 card-shadow p-4">
              <div className="grid grid-cols-5 gap-2">
                {boardChallenges.map((challenge, i) => (
                  <ChallengeCell key={i} challenge={challenge} index={i} />
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 text-xs text-gray-500 px-1">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-green-500" />Completado</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-gray-100 border border-gray-200" />Pendiente</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#f5a623]" />Centro (FREE)</span>
            </div>
          </div>

          {/* Leaderboard */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Clasificación</h2>
            {data.players.map((player, i) => (
              <button
                key={player.email}
                type="button"
                onClick={() => setSelected(player)}
                className={cn(
                  'w-full text-left transition-all duration-150',
                  selected?.email === player.email && 'ring-2 ring-[#1e2a4a] rounded-xl',
                )}
              >
                <PlayerCard player={player} rank={i + 1} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
