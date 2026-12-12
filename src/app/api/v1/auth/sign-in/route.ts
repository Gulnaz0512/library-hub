import { z } from 'zod';
import { requireOrigin } from '@/lib/auth/guard';
import { isLibrarian, safeReturnPath } from '@/lib/auth/policy';
import { ApiError } from '@/lib/api/errors';
import { mediaType, readBody, withErrors } from '@/lib/api/handler';
import { sessionClient } from '@/lib/supabase/session';

const credentials = z.object({ email: z.email().max(254), password: z.string().min(1).max(256) });

function redirectTo(location: string) {
  return new Response(null, { status: 303, headers: { Location: location, 'Cache-Control': 'private, no-store' } });
}

export const POST = withErrors(async request => {
  requireOrigin(request);
  if (mediaType(request) !== 'application/x-www-form-urlencoded') {
    throw new ApiError(415, 'FORM_REQUIRED', 'Send staff credentials from the login form.');
  }
  const form = new URLSearchParams(await readBody(request, 4000));
  const parsed = credentials.safeParse({ email: form.get('email'), password: form.get('password') });
  if (!parsed.success) return redirectTo('/login?notice=credentials');
  const client = await sessionClient();
  const { data, error } = await client.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    const unavailable = error?.name === 'AuthRetryableFetchError' || (error?.status ?? 0) >= 500;
    return redirectTo(unavailable ? '/login?notice=unavailable' : '/login?notice=credentials');
  }
  if (!isLibrarian(data.user.id, process.env.LIBRARIAN_USER_IDS)) return redirectTo('/login?notice=denied');
  return redirectTo(safeReturnPath(form.get('next')));
});
