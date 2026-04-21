/**
 * Validates that required environment variables are set.
 * Call this at startup or in API routes that need specific env vars.
 */

export function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}

export function optionalEnv(key: string, fallback: string = ""): string {
  return process.env[key] ?? fallback;
}

// Grouped validators for each integration
export const ZohoEnv = {
  isConfigured: (): boolean =>
    !!(process.env.ZOHO_CLIENT_ID &&
       process.env.ZOHO_CLIENT_SECRET &&
       process.env.ZOHO_REFRESH_TOKEN),
  clientId: () => requireEnv("ZOHO_CLIENT_ID"),
  clientSecret: () => requireEnv("ZOHO_CLIENT_SECRET"),
  refreshToken: () => requireEnv("ZOHO_REFRESH_TOKEN"),
  dealsModule: () => optionalEnv("ZOHO_DEALS_MODULE", "Deals"),
  usersModule: () => optionalEnv("ZOHO_USERS_MODULE", "users"),
};

export const SupabaseEnv = {
  url: () => requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
  anonKey: () => requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  serviceRoleKey: () => requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
};
