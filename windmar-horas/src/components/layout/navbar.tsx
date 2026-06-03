"use client"

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Home,
  Clock,
  ShoppingBag,
  Users,
  Award,
  Dice5,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Settings,
  LogOut,
  Circle,
  BarChart2,
  MapPin,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ── Types ────────────────────────────────────────────────────────

interface NavItem {
  href?: string
  label: string
  icon: React.ReactNode
  children?: { href: string; label: string }[]
}

interface HealthStatus {
  zohoFreshness?: number  // minutes since last sync
}

// ── Nav config ───────────────────────────────────────────────────

const NAV_ITEMS: NavItem[] = [
  { href: '/',            label: 'Inicio',              icon: <Home size={18} />     },
  { href: '/horas',       label: 'Análisis de Horas',   icon: <Clock size={18} />    },
  {
    label: 'Canales',
    icon: <MapPin size={18} />,
    children: [
      { href: '/canales/cambaceo',    label: 'Cambaceo'         },
      { href: '/canales/mall',        label: 'Mall / Home Depot' },
      { href: '/canales/independiente', label: 'Independiente'  },
    ],
  },
  { href: '/ventas',       label: 'Ventas',              icon: <BarChart2 size={18} />  },
  { href: '/asalariados',  label: 'Asalariados',         icon: <Users size={18} />      },
  { href: '/promotores',   label: 'Promotores',          icon: <Award size={18} />      },
  { href: '/bingo',        label: 'Bingo',               icon: <Dice5 size={18} />      },
]

// ── Health dot ───────────────────────────────────────────────────

function FreshnessColor(minutes: number | undefined) {
  if (minutes == null)  return 'bg-gray-400'
  if (minutes < 5)      return 'bg-green-400'
  if (minutes < 30)     return 'bg-yellow-400'
  return 'bg-red-400'
}

// ── Main component ───────────────────────────────────────────────

export function Navbar() {
  const pathname  = usePathname()
  const [collapsed, setCollapsed]   = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [canalOpen, setCanalOpen]   = useState(false)
  const [userOpen, setUserOpen]     = useState(false)
  const [health, setHealth]         = useState<HealthStatus>({})
  const userRef = useRef<HTMLDivElement>(null)

  // Fetch health
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => {})
  }, [])

  // Close user dropdown on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserOpen(false)
      }
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  // Auto-open canales if active
  useEffect(() => {
    if (pathname.startsWith('/canales')) setCanalOpen(true)
  }, [pathname])

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
        {!collapsed && (
          <div className="flex flex-col gap-0.5">
            <Image
              src="/windmar-logo-rev.png"
              alt="Windmar Home"
              width={120}
              height={32}
              className="object-contain"
              priority
            />
            <span className="text-[#e88b0c] text-[10px] font-semibold tracking-widest uppercase pl-0.5">
              Dashboard de Horas
            </span>
          </div>
        )}
        {collapsed && (
          <Image
            src="/windmar-logo-rev.png"
            alt="Windmar"
            width={32}
            height={32}
            className="object-contain mx-auto"
            priority
          />
        )}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
          aria-label={collapsed ? 'Expandir sidebar' : 'Colapsar sidebar'}
        >
          {collapsed ? <ChevronRight size={16} /> : <Menu size={16} />}
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => {
          if (item.children) {
            const isActive = pathname.startsWith('/canales')
            return (
              <div key="canales">
                <button
                  type="button"
                  onClick={() => setCanalOpen((v) => !v)}
                  className={cn(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                    isActive
                      ? 'nav-active'
                      : 'text-white/70 hover:text-white hover:bg-white/10',
                  )}
                  aria-expanded={canalOpen}
                >
                  <span className="flex-shrink-0">{item.icon}</span>
                  {!collapsed && (
                    <>
                      <span className="flex-1 text-left">{item.label}</span>
                      <motion.span
                        animate={{ rotate: canalOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown size={14} />
                      </motion.span>
                    </>
                  )}
                </button>
                <AnimatePresence>
                  {canalOpen && !collapsed && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden"
                    >
                      <div className="ml-6 mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
                        {item.children.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            className={cn(
                              'block px-3 py-1.5 rounded-lg text-xs transition-colors',
                              pathname === child.href
                                ? 'text-[#e88b0c] font-semibold'
                                : 'text-white/60 hover:text-white',
                            )}
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          }

          const isActive = item.href === '/'
            ? pathname === '/'
            : pathname.startsWith(item.href!)

          return (
            <Link
              key={item.href}
              href={item.href!}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                isActive
                  ? 'nav-active'
                  : 'text-white/70 hover:text-white hover:bg-white/10',
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="flex-shrink-0">{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Footer: health + user */}
      <div className="border-t border-white/10 p-3 space-y-2">
        {/* Data status */}
        {!collapsed && (
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-white/5">
            <span
              className={cn(
                'w-2 h-2 rounded-full flex-shrink-0',
                FreshnessColor(health.zohoFreshness),
              )}
            />
            <span className="text-xs text-white/50 truncate">
              {health.zohoFreshness == null
                ? 'Estado desconocido'
                : health.zohoFreshness < 5
                  ? 'Datos frescos'
                  : health.zohoFreshness < 30
                    ? `Actualizado hace ${health.zohoFreshness}m`
                    : `Datos obsoletos (${health.zohoFreshness}m)`}
            </span>
          </div>
        )}

        {/* User section */}
        <div ref={userRef} className="relative">
          <button
            type="button"
            onClick={() => setUserOpen((v) => !v)}
            className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Menú de usuario"
            aria-expanded={userOpen}
          >
            <span className="w-7 h-7 rounded-full bg-[#e88b0c] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              U
            </span>
            {!collapsed && (
              <>
                <div className="flex-1 text-left min-w-0">
                  <p className="text-xs font-medium text-white truncate">Usuario</p>
                  <p className="text-[10px] text-white/40 truncate">Admin</p>
                </div>
                <Settings size={14} className="flex-shrink-0" />
              </>
            )}
          </button>

          <AnimatePresence>
            {userOpen && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.15 }}
                className="absolute bottom-full left-0 right-0 mb-1 bg-white rounded-xl border border-gray-200 dropdown-shadow overflow-hidden z-50"
                role="menu"
              >
                <Link
                  href="/accounts"
                  className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  role="menuitem"
                >
                  <Settings size={14} />
                  Cuentas
                </Link>
                <button
                  type="button"
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100"
                  role="menuitem"
                  onClick={() => {
                    // Sign out action
                    window.location.href = '/api/auth/signout'
                  }}
                >
                  <LogOut size={14} />
                  Cerrar Sesión
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 64 : 240 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className="hidden md:flex flex-col h-screen bg-[#0D1654] flex-shrink-0 overflow-hidden sticky top-0"
        aria-label="Sidebar de navegación"
      >
        {sidebarContent}
      </motion.aside>

      {/* Mobile hamburger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-4 left-4 z-40 p-2 bg-[#0D1654] text-white rounded-lg shadow-lg"
        aria-label="Abrir menú"
      >
        <Menu size={20} />
      </button>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="md:hidden fixed inset-0 bg-black/50 z-40"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ duration: 0.2 }}
              className="md:hidden fixed left-0 top-0 h-full w-60 bg-[#0D1654] z-50 flex flex-col"
              aria-label="Sidebar de navegación móvil"
            >
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-4 p-1.5 text-white/50 hover:text-white"
                aria-label="Cerrar menú"
              >
                <X size={18} />
              </button>
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
