-- ─────────────────────────────────────────────────────────────────────────────
-- Windmar Command Puerto Rico — Migration 001: Initial Schema
-- Leaderboard materialized view, RLS policies, and supplemental indexes
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Helper: expose role from users table ────────────────────────────────────

CREATE OR REPLACE FUNCTION get_user_role()
RETURNS text AS $$
  SELECT role FROM users WHERE id = auth.uid()::text
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ─── Enable RLS on all tables ────────────────────────────────────────────────

ALTER TABLE teams         ENABLE ROW LEVEL SECURITY;
ALTER TABLE users         ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads         ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals         ENABLE ROW LEVEL SECURITY;
ALTER TABLE commissions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE roof_claims   ENABLE ROW LEVEL SECURITY;
ALTER TABLE roof_quotes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_log      ENABLE ROW LEVEL SECURITY;

-- ─── RLS policies — teams ────────────────────────────────────────────────────

-- admin: full access
CREATE POLICY "admin_teams_all"
  ON teams FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- branch_manager: see all teams (they manage across the org)
CREATE POLICY "branch_manager_teams_select"
  ON teams FOR SELECT
  USING (get_user_role() = 'branch_manager');

-- team_leader: see their own team
CREATE POLICY "team_leader_teams_select"
  ON teams FOR SELECT
  USING (
    get_user_role() = 'team_leader'
    AND id IN (
      SELECT team_id FROM users WHERE id = auth.uid()::text
    )
  );

-- consultant / sales_assist: see their own team
CREATE POLICY "consultant_teams_select"
  ON teams FOR SELECT
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND id IN (
      SELECT team_id FROM users WHERE id = auth.uid()::text
    )
  );

-- ─── RLS policies — users ────────────────────────────────────────────────────

-- admin: full access
CREATE POLICY "admin_users_all"
  ON users FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- branch_manager: see users on their teams
CREATE POLICY "branch_manager_users_select"
  ON users FOR SELECT
  USING (
    get_user_role() = 'branch_manager'
    AND team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()::text
    )
  );

-- team_leader: see members of their team
CREATE POLICY "team_leader_users_select"
  ON users FOR SELECT
  USING (
    get_user_role() = 'team_leader'
    AND team_id IN (
      SELECT team_id FROM users WHERE id = auth.uid()::text
    )
  );

-- consultant / sales_assist: see own record
CREATE POLICY "consultant_users_select_own"
  ON users FOR SELECT
  USING (id = auth.uid()::text);

-- ─── RLS policies — leads ────────────────────────────────────────────────────

-- admin: full access
CREATE POLICY "admin_leads_all"
  ON leads FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- branch_manager: leads owned by users in their teams
CREATE POLICY "branch_manager_leads_select"
  ON leads FOR SELECT
  USING (
    get_user_role() = 'branch_manager'
    AND consultant_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- team_leader: leads for their team
CREATE POLICY "team_leader_leads_select"
  ON leads FOR SELECT
  USING (
    get_user_role() = 'team_leader'
    AND consultant_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- consultant: own leads only
CREATE POLICY "consultant_leads_select"
  ON leads FOR SELECT
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

-- consultant: insert own leads
CREATE POLICY "consultant_leads_insert"
  ON leads FOR INSERT
  WITH CHECK (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

-- consultant: update own leads
CREATE POLICY "consultant_leads_update"
  ON leads FOR UPDATE
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  )
  WITH CHECK (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

-- ─── RLS policies — deals ────────────────────────────────────────────────────

-- admin: full access
CREATE POLICY "admin_deals_all"
  ON deals FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- branch_manager: deals for all users on their teams
CREATE POLICY "branch_manager_deals_select"
  ON deals FOR SELECT
  USING (
    get_user_role() = 'branch_manager'
    AND consultant_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- team_leader: deals for their team
CREATE POLICY "team_leader_deals_select"
  ON deals FOR SELECT
  USING (
    get_user_role() = 'team_leader'
    AND consultant_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- consultant: own deals only
CREATE POLICY "consultant_deals_select"
  ON deals FOR SELECT
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

-- consultant: insert own deals
CREATE POLICY "consultant_deals_insert"
  ON deals FOR INSERT
  WITH CHECK (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

-- consultant: update own deals
CREATE POLICY "consultant_deals_update"
  ON deals FOR UPDATE
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  )
  WITH CHECK (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

-- ─── RLS policies — commissions ──────────────────────────────────────────────

-- admin: full access
CREATE POLICY "admin_commissions_all"
  ON commissions FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- branch_manager: commissions for users on their teams
CREATE POLICY "branch_manager_commissions_select"
  ON commissions FOR SELECT
  USING (
    get_user_role() = 'branch_manager'
    AND user_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- team_leader: commissions for their team
CREATE POLICY "team_leader_commissions_select"
  ON commissions FOR SELECT
  USING (
    get_user_role() = 'team_leader'
    AND user_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- consultant: own commissions only
CREATE POLICY "consultant_commissions_select"
  ON commissions FOR SELECT
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND user_id = auth.uid()::text
  );

-- ─── RLS policies — roof_claims ──────────────────────────────────────────────

-- admin: full access
CREATE POLICY "admin_roof_claims_all"
  ON roof_claims FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- branch_manager: claims for users on their teams
CREATE POLICY "branch_manager_roof_claims_select"
  ON roof_claims FOR SELECT
  USING (
    get_user_role() = 'branch_manager'
    AND consultant_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- team_leader: claims for their team
CREATE POLICY "team_leader_roof_claims_select"
  ON roof_claims FOR SELECT
  USING (
    get_user_role() = 'team_leader'
    AND consultant_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- consultant: own claims only
CREATE POLICY "consultant_roof_claims_select"
  ON roof_claims FOR SELECT
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

CREATE POLICY "consultant_roof_claims_insert"
  ON roof_claims FOR INSERT
  WITH CHECK (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

CREATE POLICY "consultant_roof_claims_update"
  ON roof_claims FOR UPDATE
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  )
  WITH CHECK (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

-- ─── RLS policies — roof_quotes ──────────────────────────────────────────────

-- admin: full access
CREATE POLICY "admin_roof_quotes_all"
  ON roof_quotes FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- branch_manager: quotes for users on their teams
CREATE POLICY "branch_manager_roof_quotes_select"
  ON roof_quotes FOR SELECT
  USING (
    get_user_role() = 'branch_manager'
    AND consultant_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- team_leader: quotes for their team
CREATE POLICY "team_leader_roof_quotes_select"
  ON roof_quotes FOR SELECT
  USING (
    get_user_role() = 'team_leader'
    AND consultant_id IN (
      SELECT id FROM users
      WHERE team_id IN (
        SELECT team_id FROM users WHERE id = auth.uid()::text
      )
    )
  );

-- consultant: own quotes only
CREATE POLICY "consultant_roof_quotes_select"
  ON roof_quotes FOR SELECT
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

CREATE POLICY "consultant_roof_quotes_insert"
  ON roof_quotes FOR INSERT
  WITH CHECK (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

CREATE POLICY "consultant_roof_quotes_update"
  ON roof_quotes FOR UPDATE
  USING (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  )
  WITH CHECK (
    get_user_role() IN ('consultant', 'sales_assist')
    AND consultant_id = auth.uid()::text
  );

-- ─── RLS policies — sync_log ─────────────────────────────────────────────────

-- admin only: full access to sync_log (audit trail — no other role needs it)
CREATE POLICY "admin_sync_log_all"
  ON sync_log FOR ALL
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- ─── Supplemental indexes ────────────────────────────────────────────────────
-- (Prisma schema already defines most; these are explicit SQL for Supabase)

-- leads
CREATE INDEX IF NOT EXISTS idx_leads_status         ON leads(status);
CREATE INDEX IF NOT EXISTS idx_leads_consultant_id  ON leads(consultant_id);
CREATE INDEX IF NOT EXISTS idx_leads_created_at     ON leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_source         ON leads(source);

-- deals
CREATE INDEX IF NOT EXISTS idx_deals_stage           ON deals(stage);
CREATE INDEX IF NOT EXISTS idx_deals_consultant_id   ON deals(consultant_id);
CREATE INDEX IF NOT EXISTS idx_deals_closed_date     ON deals(closed_date DESC);
CREATE INDEX IF NOT EXISTS idx_deals_stage_changed   ON deals(stage_changed_at);
CREATE INDEX IF NOT EXISTS idx_deals_is_cancelled    ON deals(is_cancelled);

-- commissions
CREATE INDEX IF NOT EXISTS idx_commissions_user_id      ON commissions(user_id);
CREATE INDEX IF NOT EXISTS idx_commissions_status       ON commissions(status);
CREATE INDEX IF NOT EXISTS idx_commissions_deal_id      ON commissions(deal_id);
CREATE INDEX IF NOT EXISTS idx_commissions_payment_date ON commissions(payment_date);

-- ─── Leaderboard materialized view ───────────────────────────────────────────

CREATE MATERIALIZED VIEW leaderboard_stats AS
SELECT
  d.consultant_id,
  u.name                                AS rep_name,
  u.avatar_url,
  u.team_id,
  DATE_TRUNC('month', d.closed_date)   AS month,
  d.source,
  COUNT(*) FILTER (WHERE NOT d.is_cancelled) AS net_deals,
  COUNT(*) FILTER (WHERE d.is_cancelled)     AS cancelled_deals,
  COUNT(*)                                   AS gross_deals,
  COALESCE(SUM(d.system_size_kw) FILTER (WHERE NOT d.is_cancelled), 0) AS total_kw,
  COALESCE(SUM(d.epc_value)      FILTER (WHERE NOT d.is_cancelled), 0) AS total_revenue,
  CASE
    WHEN SUM(d.system_size_kw) FILTER (WHERE NOT d.is_cancelled) > 0
    THEN SUM(d.epc_value)      FILTER (WHERE NOT d.is_cancelled) /
         (SUM(d.system_size_kw) FILTER (WHERE NOT d.is_cancelled) * 1000)
    ELSE 0
  END AS avg_dollar_per_watt
FROM deals d
JOIN users u ON d.consultant_id = u.id
WHERE d.closed_date IS NOT NULL
GROUP BY
  d.consultant_id,
  u.name,
  u.avatar_url,
  u.team_id,
  DATE_TRUNC('month', d.closed_date),
  d.source;

-- Unique index required for CONCURRENTLY refresh.
-- COALESCE source to '' so that NULL values don't bypass uniqueness.
CREATE UNIQUE INDEX leaderboard_stats_idx
  ON leaderboard_stats(consultant_id, month, COALESCE(source, ''));

-- ─── Leaderboard refresh function ────────────────────────────────────────────

CREATE OR REPLACE FUNCTION refresh_leaderboard()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
