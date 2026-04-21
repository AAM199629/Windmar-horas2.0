/**
 * Resolves a Zoho user ID to the internal Supabase `users.id` UUID.
 *
 * Used by webhook handlers that receive Zoho lookup fields (Owner, Sales_Assist, etc.)
 * and need the internal user ID for foreign-key columns.
 */

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Queries the `users` table for a row matching `zoho_id`.
 *
 * @param zohoUserId  The Zoho user/rep ID (string from the Zoho webhook payload)
 * @param supabase    An authenticated Supabase client (service role)
 * @returns           Internal `users.id` UUID, or null if not found
 */
export async function lookupUserByZohoId(
  zohoUserId: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>
): Promise<string | null> {
  const { data, error } = await supabase
    .from("users")
    .select("id")
    .eq("zoho_id", zohoUserId)
    .single();

  if (error || !data) {
    return null;
  }

  return data.id as string;
}
