/**
 * Nightly sync schedule constants.
 *
 * Used by:
 *   - vercel.json  → "crons" array (Vercel Cron)
 *   - pg_cron      → Edge Function trigger (alternative)
 *
 * Schedule: 6:00 AM UTC = 2:00 AM Atlantic Standard Time (Puerto Rico, UTC-4)
 * Runs daily after midnight PR time when CRM activity is lowest.
 */

/** Cron expression for the nightly full sync. */
export const SYNC_SCHEDULE = "0 6 * * *"; // 6:00 AM UTC daily (2 AM PR time)

/** API route path for the full sync endpoint. */
export const SYNC_ENDPOINT = "/api/sync/full";
