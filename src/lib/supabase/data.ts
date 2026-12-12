import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { setupError, supabaseSettings } from './env';
import type { Database } from '@/lib/database.types';

export function dataClient() {
  const { url, local } = supabaseSettings();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key || (!key.startsWith('sb_secret_') && !(local && key.startsWith('eyJ')))) throw setupError();
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
