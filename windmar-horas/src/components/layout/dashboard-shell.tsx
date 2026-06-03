"use client"

import { Navbar } from './navbar'

interface DashboardShellProps {
  children: React.ReactNode
}

export function DashboardShell({ children }: DashboardShellProps) {
  return (
    <div className="flex h-screen bg-windmar-light overflow-hidden">
      <Navbar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-[1600px] mx-auto p-4 md:p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
