import { requireOrigin } from '@/lib/auth/guard';
import { ApiError } from '@/lib/api/errors';
import { withErrors } from '@/lib/api/handler';
import { sessionClient } from '@/lib/supabase/session';

export const POST = withErrors(async request => {
  requireOrigin(request);
  const client = await sessionClient();
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error && error.name !== 'AuthSessionMissingError') {
    throw new ApiError(503, 'AUTH_UNAVAILABLE', 'Sign-out is temporarily unavailable.');
  }
  return new Response(null, { status: 303, headers: { Location: '/login', 'Cache-Control': 'private, no-store' } });
});
