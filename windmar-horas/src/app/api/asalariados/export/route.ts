import { NextRequest, NextResponse } from 'next/server'
import ExcelJS from 'exceljs'
import { getActiveAsalariados } from '@/lib/redshift'
import { getAllComunicados } from '@/lib/asalariados-kv'
import { requireRole } from '@/lib/session'

export async function GET(req: NextRequest) {
  const user = await requireRole(['admin', 'supervisor'])
  if (!user) {
    return NextResponse.json({ error: 'Forbidden', code: 'FORBIDDEN' }, { status: 403 })
  }

  const month = req.nextUrl.searchParams.get('month') || new Date().toISOString().slice(0, 7)

  try {
    const [asalariados, comunicados] = await Promise.all([
      getActiveAsalariados(),
      getAllComunicados(),
    ])

    const comunicadoMap = new Map(comunicados.map(c => [c.nombre, c]))

    const wb = new ExcelJS.Workbook()
    const ws = wb.addWorksheet('Asalariados')

    ws.columns = [
      { header: 'Nombre', key: 'name', width: 30 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Rol', key: 'salesRole', width: 25 },
      { header: 'Ciudad', key: 'city', width: 20 },
      { header: 'Supervisor', key: 'supervisor', width: 25 },
      { header: 'Fecha Contrato', key: 'hireDate', width: 15 },
      { header: 'Estado Comunicado', key: 'comunicadoStatus', width: 20 },
    ]

    ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
    ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E2A4A' } }

    for (const a of asalariados as Array<{
      name: string; email: string; salesrole: string; city: string; supervisor: string; hiredate: string
    }>) {
      const comunicado = comunicadoMap.get(a.name)
      ws.addRow({
        ...a,
        comunicadoStatus: comunicado?.status || 'none',
      })
    }

    const buffer = await wb.xlsx.writeBuffer()
    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="asalariados-${month}.xlsx"`,
      },
    })
  } catch (err) {
    console.error('[asalariados/export]', err)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL' }, { status: 500 })
  }
}
