// ShiftRow — raw row from STIP CSV or shift_instances_view
export type ShiftRow = {
  name: string
  email: string
  shiftId: string
  shiftName: string
  location: string
  shiftType: string
  shiftStatus: 'Completed' | 'Missed' | 'Upcoming' | string
  date: string           // YYYY-MM-DD
  startTime: string      // HH:MM
  endTime: string        // HH:MM
  region: string
  userId: string
  clockIn: string
  adminClockIn: string
  clockOut: string
  adminClockOut: string
  autoClockedOut: string // 'Yes' | 'No'
  shiftHours: string     // "HH:MM"
  reasonForLeaving: string
}

export type DayShiftSummary = {
  date: string
  shiftType: string
  shiftStatus: string
  canal: 'cambaceo' | 'mall' | 'independiente' | 'excluded'
  hours: number
  autoClockedOut: boolean
  location: string
}

export type EmployeeSummary = {
  email: string
  name: string
  horasSinACO: number
  horasConACO: number
  days: DayShiftSummary[]
}

export type ChannelMetrics = {
  canal: string
  turnosCreados: number
  turnosAsignados: number
  turnosPonchados: number
  turnosMissed: number
  turnosAM: number
  turnosPM: number
  individuosUnicos: number
  sinAsignar: number
}

export type WeeklyReport = {
  weekKey: string        // "YYYY-MM-DD_YYYY-MM-DD"
  from: string
  to: string
  employees: EmployeeSummary[]
  channels: ChannelMetrics[]
  uploadedAt: string
}

export type NominaEntry = {
  email: string
  name: string
  salesRole: string
  horasSinACO: number
  horasConACO: number
  metHoursAuto: boolean
  metHoursOverride?: boolean
  sickHours?: number
  vacationHours?: number
  comentarios?: string
}

export type NominaData = {
  weekKey: string
  entries: NominaEntry[]
  savedAt: string
  savedBy: string
}

export type VentaRow = {
  email: string
  name: string
  month: string          // YYYY-MM
  solar: number
  roofing: number
  water: number
  pps: number
  cdbg: number
  asistidas: number
  total: number
}

export type ComunicadoStatus = 'none' | 'comunicado1' | 'comunicado2' | 'terminacion'

export type ComunicadoRecord = {
  nombre: string
  email: string
  status: ComunicadoStatus
  month: string
  approvedBy?: string
  approvedAt?: string
  notes?: string
}

export type MallBoothDealDetail = {
  location: string
  month: string
  pipeline: string
  isCancelled: boolean
  salesRep: string
  closingDate: string
  dealId: string
  dealName?: string
  amount?: number
}

export type MallBoothLeadDetail = {
  location: string
  month: string
  leadOwner: string
  createdDate: string
  leadId: string
  leadName?: string
}

export type VendedorPerformanceRow = {
  email: string
  name: string
  supervisor: string
  turnosCompleted: number
  turnosMissed: number
  ventasCambaceo: number
  ventasTotales: number
  weeklyBreakdown?: WeekBreakdown[]
}

export type CoordinadorRow = {
  name: string
  leads: number
  ventas: number
}

export type WeekBreakdown = {
  weekKey: string
  turnosCompleted: number
  turnosMissed: number
  ventasCambaceo: number
}

export type CambaceoPerformanceData = {
  month: string
  coordinadores: CoordinadorRow[]
  vendedores: VendedorPerformanceRow[]
  weeklyBreakdown: {
    weekKey: string
    turnosCompleted: number
    turnosMissed: number
    ventasCambaceo: number
  }[]
  totals: {
    turnosCompleted: number
    turnosMissed: number
    ventasCambaceo: number
    completionRate: number
  }
}

export type User = {
  email: string
  name: string
  role: 'admin' | 'supervisor' | 'viewer'
  createdAt: string
}

export type BingoChallenge = {
  id: number
  description: string
  completed: boolean
}

export type BingoPlayer = {
  name: string
  email: string
  challenges: BingoChallenge[]
  linesCompleted: number
  boardCompleted: boolean
  prize: number
}
