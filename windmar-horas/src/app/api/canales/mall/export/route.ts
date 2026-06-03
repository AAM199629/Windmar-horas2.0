import { NextRequest, NextResponse } from 'next/server'
import ExcelJS from 'exceljs'
import { getMallBoothDeals, getMallBoothLeads } from '@/lib/redshift'

export async function GET(req: NextRequest) {
  const year = Number(req.nextUrl.searchParams.get('year') || new Date().getFullYear())

  const [deals, leads] = await Promise.all([
    getMallBoothDeals(year),
    getMallBoothLeads(year),
  ])

  const wb = new ExcelJS.Workbook()
  wb.creator = 'Windmar Horas'

  // Sheet 1: Ventas por Ubicación
  const ws1 = wb.addWorksheet('Ventas por Ubicación')
  ws1.columns = [
    { header: 'Ubicación', key: 'location', width: 25 },
    { header: 'Mes', key: 'month', width: 12 },
    { header: 'Pipeline', key: 'pipeline', width: 25 },
    { header: 'Cancelada', key: 'isCancelled', width: 12 },
    { header: 'Vendedor', key: 'salesRep', width: 30 },
    { header: 'Fecha Cierre', key: 'closingDate', width: 15 },
  ]
  ws1.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  ws1.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E2A4A' } }
  deals.forEach(d => ws1.addRow(d))

  // Sheet 2: Leads
  const ws2 = wb.addWorksheet('Leads por Ubicación')
  ws2.columns = [
    { header: 'Ubicación', key: 'location', width: 25 },
    { header: 'Mes', key: 'month', width: 12 },
    { header: 'Lead Owner', key: 'leadOwner', width: 30 },
    { header: 'Fecha Creación', key: 'createdDate', width: 15 },
  ]
  ws2.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  ws2.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E2A4A' } }
  leads.forEach(l => ws2.addRow(l))

  const buffer = await wb.xlsx.writeBuffer()

  return new NextResponse(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="mall-export-${year}.xlsx"`,
    },
  })
}
