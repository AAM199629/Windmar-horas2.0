-- ─────────────────────────────────────────────────────────────────────────────
-- Windmar Command Puerto Rico — Migration 002: Commission Auto-Create Trigger
--
-- When a deal's stage is set to 'signed' (first time), automatically create an
-- estimated commission record for the consultant using the tiered rate:
--   ≤ 8 kW  → $0.60 / W
--   ≤ 12 kW → $0.55 / W
--   > 12 kW → $0.50 / W
--   Battery → +$500 flat per unit
-- ─────────────────────────────────────────────────────────────────────────────

-- ─── Helper: calculate solar commission amount from kW + battery count ───────

CREATE OR REPLACE FUNCTION calculate_solar_commission(
  p_kw      NUMERIC,
  p_battery INT DEFAULT 0
)
RETURNS NUMERIC AS $$
DECLARE
  v_watts     NUMERIC;
  v_rate      NUMERIC;
  v_solar_amt NUMERIC;
  v_batt_amt  NUMERIC;
BEGIN
  v_watts := COALESCE(p_kw, 0) * 1000;

  -- Tiered rate by system size
  IF COALESCE(p_kw, 0) <= 8 THEN
    v_rate := 0.60;
  ELSIF COALESCE(p_kw, 0) <= 12 THEN
    v_rate := 0.55;
  ELSE
    v_rate := 0.50;
  END IF;

  v_solar_amt := v_watts * v_rate;
  v_batt_amt  := COALESCE(p_battery, 0) * 500.00;

  RETURN ROUND(v_solar_amt + v_batt_amt, 2);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- ─── Trigger function ────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION trg_auto_create_commission()
RETURNS TRIGGER AS $$
DECLARE
  v_amount NUMERIC;
BEGIN
  -- Only fire when stage transitions TO 'signed' for the first time
  -- (OLD stage was not 'signed', NEW stage is 'signed', deal not cancelled)
  IF (OLD.stage IS DISTINCT FROM 'signed'::text OR OLD.stage IS NULL)
     AND NEW.stage = 'signed'
     AND NOT NEW.is_cancelled
     AND NEW.consultant_id IS NOT NULL
  THEN
    -- Skip if a commission record already exists for this deal + user (idempotent)
    IF NOT EXISTS (
      SELECT 1 FROM commissions
      WHERE deal_id = NEW.id
        AND user_id  = NEW.consultant_id
        AND type     = 'solar'
        AND line_level = 'direct'
    ) THEN
      v_amount := calculate_solar_commission(
        NEW.system_size_kw::NUMERIC,
        COALESCE(NEW.battery_count, 0)
      );

      INSERT INTO commissions (
        id,
        deal_id,
        user_id,
        type,
        line_level,
        amount,
        status,
        paid_amount,
        chargeback_amount,
        created_at,
        updated_at
      ) VALUES (
        gen_random_uuid()::text,
        NEW.id,
        NEW.consultant_id,
        'solar',
        'direct',
        v_amount,
        'estimated',
        0,
        0,
        NOW(),
        NOW()
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ─── Attach trigger to deals table ───────────────────────────────────────────

DROP TRIGGER IF EXISTS auto_create_commission_on_signed ON deals;

CREATE TRIGGER auto_create_commission_on_signed
  AFTER UPDATE ON deals
  FOR EACH ROW
  EXECUTE FUNCTION trg_auto_create_commission();

-- Also fire on INSERT so deals created directly in 'signed' stage get a commission
DROP TRIGGER IF EXISTS auto_create_commission_on_insert ON deals;

CREATE TRIGGER auto_create_commission_on_insert
  AFTER INSERT ON deals
  FOR EACH ROW
  WHEN (NEW.stage = 'signed' AND NOT NEW.is_cancelled AND NEW.consultant_id IS NOT NULL)
  EXECUTE FUNCTION trg_auto_create_commission();
