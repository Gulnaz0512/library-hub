import 'server-only';
import { ApiError } from '@/lib/api/errors';

export function setupError() {
  return new ApiError(503, 'SETUP_REQUIRED', 'LibraryHub needs a Supabase connection. Follow the local setup instructions.');
}

export function supabaseSettings() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publicKey) throw setupError();
  try {
    const parsed = new URL(url);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if (parsed.username || parsed.password || (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:'))) throw setupError();
    if (local ? !/^(sb_publishable_|eyJ)/.test(publicKey) : !publicKey.startsWith('sb_publishable_')) throw setupError();
    return { url, publicKey, local };
  } catch {
    throw setupError();
  }
}
