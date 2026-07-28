import { createClient, type SupabaseClient, type User as SupabaseUser } from '@supabase/supabase-js';
import { env, isSupabaseConfigured } from '../config/env.js';

let supabaseAdmin: SupabaseClient | null = null;
let supabaseAnon: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseConfigured || !env.SUPABASE_URL) {
    throw Object.assign(new Error('Supabase is not configured'), {
      status: 503,
      code: 'SUPABASE_NOT_CONFIGURED',
    });
  }
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(
      env.SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_ANON_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
  }
  return supabaseAdmin;
}

export function getSupabaseAnon(): SupabaseClient {
  if (!isSupabaseConfigured || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw Object.assign(new Error('Supabase is not configured'), {
      status: 503,
      code: 'SUPABASE_NOT_CONFIGURED',
    });
  }
  if (!supabaseAnon) {
    supabaseAnon = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return supabaseAnon;
}

export async function verifyAccessToken(token: string): Promise<SupabaseUser> {
  const { data, error } = await getSupabaseAnon().auth.getUser(token);
  if (error || !data.user) {
    throw Object.assign(new Error('Invalid or expired token'), {
      status: 401,
      code: 'UNAUTHORIZED',
    });
  }
  return data.user;
}
