import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { supabaseSettings } from './env';

const maxAge = 60 * 60 * 24 * 30;
const chunkSize = 3000;
const maxChunks = 8;

type CookieOptions = { httpOnly: boolean; secure: boolean; sameSite: 'lax'; path: string; maxAge: number };
export type SessionCookies = {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, options: CookieOptions): unknown;
};

export function sessionClientFor(jar: SessionCookies) {
  const { url, publicKey, local } = supabaseSettings();
  const secure = new URL(url).protocol === 'https:' || !local;
  const options: CookieOptions = { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge };
  const storage = {
    getItem(key: string) {
      const count = Number(jar.get(key)?.value ?? 0);
      if (!Number.isInteger(count) || count < 1 || count > maxChunks) return null;
      const chunks = Array.from({ length: count }, (_, index) => jar.get(key + '.' + index)?.value);
      if (chunks.some(chunk => !chunk) || chunks.some(chunk => !/^[\w-]+$/.test(chunk!))) return null;
      return Buffer.from(chunks.join(''), 'base64url').toString('utf8');
    },
    setItem(key: string, value: string) {
      const text = Buffer.from(value).toString('base64url');
      const chunks = text.match(new RegExp('.{1,' + chunkSize + '}', 'g')) ?? [];
      if (chunks.length > maxChunks) throw new Error('Session exceeds cookie capacity.');
      const oldCount = Math.min(Number(jar.get(key)?.value) || 0, maxChunks);
      for (let index = 0; index < Math.max(chunks.length, oldCount); index++) {
        const chunk = chunks[index];
        jar.set(key + '.' + index, chunk ?? '', chunk ? options : { ...options, maxAge: 0 });
      }
      jar.set(key, String(chunks.length), options);
    },
    removeItem(key: string) {
      const clear = { ...options, maxAge: 0 };
      for (let index = 0; index < maxChunks; index++) {
        const name = key + '.' + index;
        if (jar.get(name)) jar.set(name, '', clear);
      }
      jar.set(key, '', clear);
    },
  };
  return createClient(url, publicKey, {
    auth: { storage, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'lh-staff-session' },
  });
}

export async function sessionClient(readonly = false) {
  const jar = await cookies();
  return sessionClientFor({
    get: name => jar.get(name),
    set: (name, value, options) => { if (!readonly) jar.set(name, value, options); },
  });
}
