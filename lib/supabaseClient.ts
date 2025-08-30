import { createClient, SupabaseClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// Create client only when both env vars are available. Don't throw during import to allow builds
// to succeed in environments where env vars are not present (e.g. local dev without .env.local).
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null

/**
 * Helper to get a Supabase client or throw a helpful error.
 * Use this in server-side code that requires Supabase and where you expect env vars to be present.
 */
export function getSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase client is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in your environment.'
    )
  }

  return supabase
}
