import { createClient } from '@supabase/supabase-js';
import { localSupabase } from './local-guards.mjs';

const variablePrefix = process.argv.includes('--nonstaff') ? 'NONSTAFF' : 'DEMO';
const email = process.env['LIBRARYHUB_' + variablePrefix + '_EMAIL'];
const password = process.env['LIBRARYHUB_' + variablePrefix + '_PASSWORD'];
const key = process.env.SUPABASE_SECRET_KEY;
if (!email || !password || password.length < 12 || !key) {
  throw new Error('Set the local demo email, a password of at least 12 characters, and SUPABASE_SECRET_KEY.');
}
const client = createClient(localSupabase(), key, { auth: { persistSession: false, autoRefreshToken: false } });
const result = await client.auth.admin.createUser({ email, password, email_confirm: true });
if (result.error && result.error.code !== 'email_exists' && result.error.code !== 'user_already_exists') {
  throw new Error('Local staff bootstrap failed (' + result.error.code + ').');
}
let user = result.data.user;
if (!user) {
  const publicClient = createClient(localSupabase(), process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const attempt = await publicClient.auth.signInWithPassword({ email, password });
  if (!attempt.data.user) throw new Error('The local address already exists and the supplied password did not verify.');
  user = attempt.data.user;
  await publicClient.auth.signOut({ scope: 'local' });
}
console.log(user.id);
