/**
 * Commission calculation engine
 * Mirrors the SQL function `calculate_solar_commission` in migration 002.
 */

export const COMMISSION_RULES = {
  solar: {
    tiers: [
      { maxKw: 8,        ratePerWatt: 0.60 },
      { maxKw: 12,       ratePerWatt: 0.55 },
      { maxKw: Infinity, ratePerWatt: 0.50 },
    ],
  },
  battery: {
    flatRatePerUnit: 500,
  },
  overrides: {
    firstLine:  0.10,  // $/W on mentored rep's deals
    secondLine: 300,   // flat per deal
  },
  chargeback: {
    windowMonths: 12,
  },
} as const;

/**
 * Calculate the estimated solar commission for a single deal.
 *
 * @param kw        System size in kilowatts
 * @param batteries Number of battery units
 * @returns         Commission amount in USD (rounded to 2 decimal places)
 */
export function calcSolarCommission(kw: number, batteries: number = 0): number {
  const watts = kw * 1000;
  const tier  = COMMISSION_RULES.solar.tiers.find((t) => kw <= t.maxKw);
  const rate  = tier?.ratePerWatt ?? 0.50;

  const solarAmount   = watts * rate;
  const batteryAmount = batteries * COMMISSION_RULES.battery.flatRatePerUnit;

  return Math.round((solarAmount + batteryAmount) * 100) / 100;
}

/**
 * Derive initials from a full name (first + last letters of first two words).
 */
export function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
