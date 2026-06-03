import { Pool } from 'pg'
import type { MallBoothDealDetail, MallBoothLeadDetail } from './types'

let pool: Pool | null = null

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      host: process.env.REDSHIFT_HOST,
      port: Number(process.env.REDSHIFT_PORT || 5439),
      database: process.env.REDSHIFT_DB,
      user: process.env.REDSHIFT_USER,
      password: process.env.REDSHIFT_PASSWORD,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ssl: { rejectUnauthorized: false },
    })
  }
  return pool
}

export async function queryRedshift<T = Record<string, unknown>>(
  sql: string,
  params?: unknown[]
): Promise<T[]> {
  const client = await getPool().connect()
  try {
    const result = await client.query(sql, params)
    return result.rows as T[]
  } finally {
    client.release()
  }
}

// ── Won-deal stage filter (reusable string, NOT a parameter) ──────────────
// Redshift doesn't support parameterized IN lists — embed as literal.
const EXCLUDED_STAGES = `'Cancelled', 'New Deal', 'Cuestionario Submited'`

// ── Sales Summary ──────────────────────────────────────────────────────────

export async function getSalesGroupedByPeriod(from: string, to: string) {
  return queryRedshift(`
    SELECT
      stm.sales_role         AS "salesRole",
      ms.lead_source         AS "leadSource",
      COUNT(*)               AS ventas,
      SUM(d.amount)          AS monto
    FROM dwh.fact_deals d
    JOIN dwh.dim_staff st
      ON st.id_staff = d.id_staff AND st.is_current = true
    JOIN dwh.dim_marketing_source ms
      ON ms.id_marketing_source = d.id_marketing_source
    JOIN dwh.dim_status_reason sr
      ON sr.id_status_reason = d.id_status_reason AND sr.is_current = true
    LEFT JOIN dw_zoho.dim_sales_team_member stm
      ON LOWER(stm.email) = LOWER(st.sale_rep_email)
    WHERE d.closing_date BETWEEN $1 AND $2
      AND sr.stage NOT IN (${EXCLUDED_STAGES})
    GROUP BY stm.sales_role, ms.lead_source
  `, [from, to])
}

export async function getMallBoothSalesByPeriod(from: string, to: string) {
  return queryRedshift(`
    SELECT
      COALESCE(NULLIF(ops.booth, ''), ms.lead_source) AS booth,
      COUNT(CASE WHEN sr.stage NOT IN (${EXCLUDED_STAGES}) THEN 1 END) AS ventas,
      COUNT(CASE WHEN sr.stage = 'Cancelled' THEN 1 END)               AS cancelaciones
    FROM dwh.fact_deals d
    JOIN dwh.dim_operations_details ops
      ON ops.id_operations_details = d.id_operations_details
    JOIN dwh.dim_marketing_source ms
      ON ms.id_marketing_source = d.id_marketing_source
    JOIN dwh.dim_status_reason sr
      ON sr.id_status_reason = d.id_status_reason AND sr.is_current = true
    WHERE d.closing_date BETWEEN $1 AND $2
      AND (ms.lead_source ILIKE '%mall%'
        OR ms.lead_source ILIKE '%home depot%'
        OR ms.lead_source ILIKE '%booth%')
    GROUP BY COALESCE(NULLIF(ops.booth, ''), ms.lead_source)
  `, [from, to])
}

export async function getCambaceoDealsByPeriod(from: string, to: string) {
  return queryRedshift(`
    SELECT
      st.sale_rep_email AS coordinador,
      COUNT(CASE WHEN sr.stage NOT IN (${EXCLUDED_STAGES}) THEN 1 END) AS ventas,
      COUNT(DISTINCT d.zoho_deal_id)                                    AS leads
    FROM dwh.fact_deals d
    JOIN dwh.dim_staff st
      ON st.id_staff = d.id_staff AND st.is_current = true
    JOIN dwh.dim_marketing_source ms
      ON ms.id_marketing_source = d.id_marketing_source
    JOIN dwh.dim_status_reason sr
      ON sr.id_status_reason = d.id_status_reason AND sr.is_current = true
    WHERE d.closing_date BETWEEN $1 AND $2
      AND ms.lead_source = 'Canvassing'
    GROUP BY st.sale_rep_email
  `, [from, to])
}

export async function getIndependienteSalesByPeriod(from: string, to: string) {
  return queryRedshift(`
    SELECT
      ms.lead_source                         AS "leadSource",
      COALESCE(NULLIF(ops.booth, ''), '')    AS "boothName",
      COUNT(*)                               AS ventas
    FROM dwh.fact_deals d
    JOIN dwh.dim_marketing_source ms
      ON ms.id_marketing_source = d.id_marketing_source
    JOIN dwh.dim_operations_details ops
      ON ops.id_operations_details = d.id_operations_details
    JOIN dwh.dim_status_reason sr
      ON sr.id_status_reason = d.id_status_reason AND sr.is_current = true
    WHERE d.closing_date BETWEEN $1 AND $2
      AND ms.lead_source != 'Canvassing'
      AND ms.lead_source NOT ILIKE '%mall%'
      AND ms.lead_source NOT ILIKE '%home depot%'
      AND ms.lead_source NOT ILIKE '%booth%'
    GROUP BY ms.lead_source, COALESCE(NULLIF(ops.booth, ''), '')
  `, [from, to])
}

export async function getSellersSummary() {
  return queryRedshift(`
    SELECT
      COUNT(*) AS total,
      COUNT(CASE WHEN s.sales_role ILIKE '%Empleado%' THEN 1 END) AS asalariados,
      COUNT(CASE WHEN s.sales_role NOT ILIKE '%Empleado%' THEN 1 END) AS "fullCommission"
    FROM dw_zoho.dim_sales_team_member s
    WHERE s.status = 'Activo'
  `)
}

// ── Mall Booth Details ─────────────────────────────────────────────────────

export async function getMallBoothDeals(year: number): Promise<MallBoothDealDetail[]> {
  // Redshift lowercases all column names in results — map explicitly
  const rows = await queryRedshift<Record<string, unknown>>(`
    SELECT
      COALESCE(NULLIF(ops.booth, ''), ms.lead_source) AS location,
      TO_CHAR(d.closing_date, 'YYYY-MM')              AS month,
      prof.pipeline                                   AS pipeline,
      (sr.stage = 'Cancelled')                        AS is_cancelled,
      st.sale_rep_email                               AS sales_rep,
      d.closing_date                                  AS closing_date,
      d.zoho_deal_id                                  AS deal_id,
      prof.deal_name                                  AS deal_name,
      d.amount
    FROM dwh.fact_deals d
    JOIN dwh.dim_staff st
      ON st.id_staff = d.id_staff AND st.is_current = true
    JOIN dwh.dim_profiles prof
      ON prof.id_profile = d.id_profile
    JOIN dwh.dim_status_reason sr
      ON sr.id_status_reason = d.id_status_reason AND sr.is_current = true
    JOIN dwh.dim_operations_details ops
      ON ops.id_operations_details = d.id_operations_details
    JOIN dwh.dim_marketing_source ms
      ON ms.id_marketing_source = d.id_marketing_source
    WHERE EXTRACT(YEAR FROM d.closing_date) = $1
      AND (ms.lead_source ILIKE '%mall%'
        OR ms.lead_source ILIKE '%home depot%'
        OR ms.lead_source ILIKE '%booth%')
    ORDER BY d.closing_date DESC
  `, [year])
  return rows.map(r => ({
    location:    String(r.location   ?? ''),
    month:       String(r.month      ?? ''),
    pipeline:    String(r.pipeline   ?? ''),
    isCancelled: Boolean(r.is_cancelled),
    salesRep:    String(r.sales_rep  ?? ''),
    closingDate: String(r.closing_date ?? ''),
    dealId:      String(r.deal_id    ?? ''),
    dealName:    String(r.deal_name  ?? ''),
    amount:      Number(r.amount     ?? 0),
  }))
}

export async function getMallBoothLeads(year: number): Promise<MallBoothLeadDetail[]> {
  const rows = await queryRedshift<Record<string, unknown>>(`
    SELECT
      ls.lead_source                          AS location,
      TO_CHAR(fl.modified_time, 'YYYY-MM')    AS month,
      emp.staff                               AS lead_owner,
      fl.modified_time                        AS created_date,
      fl.zoho_lead_id                         AS lead_id,
      dl.full_name                            AS lead_name
    FROM dwh.fact_leads fl
    JOIN dwh.dim_lead dl
      ON dl.id_lead = fl.id_lead AND dl.is_current = true
    JOIN dwh.dim_employee emp
      ON emp.id_employee = fl.id_employee AND emp.is_current = true
    JOIN dwh.dim_lead_source ls
      ON ls.id_lead_source = fl.id_lead_source
    WHERE EXTRACT(YEAR FROM fl.modified_time) = $1
      AND (ls.lead_source ILIKE '%mall%'
        OR ls.lead_source ILIKE '%home depot%'
        OR ls.lead_source ILIKE '%booth%')
    ORDER BY fl.modified_time DESC
  `, [year])
  return rows.map(r => ({
    location:    String(r.location     ?? ''),
    month:       String(r.month        ?? ''),
    leadOwner:   String(r.lead_owner   ?? ''),
    createdDate: String(r.created_date ?? ''),
    leadId:      String(r.lead_id      ?? ''),
    leadName:    String(r.lead_name    ?? ''),
  }))
}

// ── Trends ─────────────────────────────────────────────────────────────────

export async function getSalesTrendsByMonth(months: number) {
  return queryRedshift(`
    SELECT
      TO_CHAR(d.closing_date, 'YYYY-MM') AS month,
      ms.lead_source                     AS channel,
      prof.pipeline                      AS pipeline,
      COUNT(*)                           AS ventas
    FROM dwh.fact_deals d
    JOIN dwh.dim_profiles prof
      ON prof.id_profile = d.id_profile
    JOIN dwh.dim_marketing_source ms
      ON ms.id_marketing_source = d.id_marketing_source
    JOIN dwh.dim_status_reason sr
      ON sr.id_status_reason = d.id_status_reason AND sr.is_current = true
    WHERE d.closing_date >= DATEADD(month, -$1, CURRENT_DATE)
      AND sr.stage NOT IN (${EXCLUDED_STAGES})
    GROUP BY TO_CHAR(d.closing_date, 'YYYY-MM'), ms.lead_source, prof.pipeline
    ORDER BY month
  `, [months])
}

// ── Asalariados ────────────────────────────────────────────────────────────

export async function getActiveAsalariados() {
  return queryRedshift(`
    SELECT
      s.full_name                          AS name,
      s.email,
      s.sales_role                         AS salesrole,
      s.empleado_consultor_start_date      AS hiredate,
      COALESCE(
        s.fecha_terminacion_asalariado,
        s.consultor_asalariado_end_date
      )                                    AS terminationdate,
      s.memo,
      s.owner_name                         AS supervisor,
      s.ciudad                             AS city
    FROM dw_zoho.dim_sales_team_member s
    WHERE s.sales_role ILIKE '%Empleado%'
      AND s.status = 'Activo'
      AND (s.fecha_terminacion_asalariado IS NULL
        OR s.fecha_terminacion_asalariado > CURRENT_DATE)
    ORDER BY s.full_name
  `)
}

export async function getVentasFromRedshift(fromDate: string, toDate: string) {
  const rows = await queryRedshift<Record<string, unknown>>(`
    SELECT
      st.sale_rep_email AS email,
      TO_CHAR(
        CASE WHEN f.financing_source = 'CDBG'
          THEN t.installation_completion_date
          ELSE d.closing_date
        END,
        'YYYY-MM'
      )                                                              AS month,
      prof.pipeline                                                  AS pipeline,
      f.financing_source                                             AS finance_company,
      CASE WHEN st.trainee_sales IS NOT NULL AND st.trainee_sales != ''
        THEN true ELSE false END                                     AS is_assisted,
      st.trainee_sales                                               AS sales_rep_assist_trainee,
      st.trainee_sales                                               AS trainee_sales,
      d.amount,
      d.zoho_deal_id                                                 AS deal_id
    FROM dwh.fact_deals d
    JOIN dwh.dim_staff st
      ON st.id_staff = d.id_staff AND st.is_current = true
    JOIN dwh.dim_profiles prof
      ON prof.id_profile = d.id_profile
    JOIN dwh.dim_finance_legal f
      ON f.id_finance_legal = d.id_finance_legal AND f.is_current = true
    JOIN dwh.dim_timeline t
      ON t.id_timeline = d.id_timeline AND t.is_current = true
    JOIN dwh.dim_status_reason sr
      ON sr.id_status_reason = d.id_status_reason AND sr.is_current = true
    WHERE d.closing_date BETWEEN $1 AND $2
      AND sr.stage NOT IN (${EXCLUDED_STAGES})
    ORDER BY month, st.sale_rep_email
  `, [fromDate, toDate])
  return rows.map(r => ({
    email:                   String(r.email                     ?? ''),
    month:                   String(r.month                     ?? ''),
    pipeline:                String(r.pipeline                  ?? ''),
    financeCompany:          String(r.finance_company           ?? ''),
    isAssisted:              Boolean(r.is_assisted),
    salesRepAssistTrainee:   String(r.sales_rep_assist_trainee  ?? ''),
    traineeSales:            String(r.trainee_sales             ?? ''),
    amount:                  Number(r.amount                    ?? 0),
    dealId:                  String(r.deal_id                   ?? ''),
  }))
}

// ── Cambaceo Performance ───────────────────────────────────────────────────

export async function getMonthDeals(from: string, to: string) {
  return queryRedshift(`
    SELECT
      st.sale_rep_email AS email,
      st.sales_rep      AS name,
      ms.lead_source    AS channel,
      COUNT(*)          AS ventas
    FROM dwh.fact_deals d
    JOIN dwh.dim_staff st
      ON st.id_staff = d.id_staff AND st.is_current = true
    JOIN dwh.dim_marketing_source ms
      ON ms.id_marketing_source = d.id_marketing_source
    JOIN dwh.dim_status_reason sr
      ON sr.id_status_reason = d.id_status_reason AND sr.is_current = true
    WHERE d.closing_date BETWEEN $1 AND $2
      AND sr.stage NOT IN (${EXCLUDED_STAGES})
    GROUP BY st.sale_rep_email, st.sales_rep, ms.lead_source
  `, [from, to])
}

export async function getMonthLeadsByCoordinator(from: string, to: string) {
  return queryRedshift(`
    SELECT
      emp.coordinador_de_canvaseo AS coordinator,
      COUNT(*)                    AS leads
    FROM dwh.fact_leads fl
    JOIN dwh.dim_employee emp
      ON emp.id_employee = fl.id_employee AND emp.is_current = true
    JOIN dwh.dim_lead_source ls
      ON ls.id_lead_source = fl.id_lead_source
    WHERE fl.modified_time BETWEEN $1 AND $2
      AND ls.lead_source = 'Canvassing'
    GROUP BY emp.coordinador_de_canvaseo
  `, [from, to])
}
