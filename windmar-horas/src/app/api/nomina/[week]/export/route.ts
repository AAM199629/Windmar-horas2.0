import { NextRequest, NextResponse } from 'next/server'
import ExcelJS from 'exceljs'
import { getNomina } from '@/lib/nomina-kv'
import { requireRole } from '@/lib/session'

export async function GET(req: NextRequest, { params }: { params: Promise<{ week: string }> }) {
  const { week } = await params
  const user = await requireRole(['admin', 'supervisor'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  const nomina = await getNomina(week)
  if (!nomina) return NextResponse.json({ error: 'Not found', code: 'NOT_FOUND' }, { status: 404 })

  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet('Nómina')
  ws.columns = [
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Nombre', key: 'name', width: 25 },
    { header: 'Rol', key: 'salesRole', width: 25 },
    { header: 'Horas sin ACO', key: 'horasSinACO', width: 15 },
    { header: 'Horas con ACO', key: 'horasConACO', width: 15 },
    { header: 'Cumplió', key: 'met', width: 10 },
    { header: 'Horas Enfermedad', key: 'sickHours', width: 18 },
    { header: 'Horas Vacaciones', key: 'vacationHours', width: 18 },
    { header: 'Comentarios', key: 'comentarios', width: 40 },
  ]
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E2A4A' } }

  for (const entry of nomina.entries) {
    ws.addRow({
      ...entry,
      met: entry.metHoursOverride ?? entry.metHoursAuto ? 'Sí' : 'No',
    })
  }

  const buffer = await wb.xlsx.writeBuffer()
  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="nomina-${week}.xlsx"`,
    },
  })
}
