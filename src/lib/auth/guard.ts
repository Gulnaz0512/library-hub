import 'server-only';
import { ApiError } from '@/lib/api/errors';
import { sessionClient } from '@/lib/supabase/session';
import { allowsOrigin, isLibrarian } from './policy';

export async function verifiedStaff(readonly = false) {
  const client = await sessionClient(readonly);
  const { data, error } = await client.auth.getUser();
  if (error && (error.status === 0 || (error.status ?? 0) >= 500 || error.name === 'AuthRetryableFetchError')) {
    throw new ApiError(503, 'AUTH_UNAVAILABLE', 'Sign-in verification is temporarily unavailable.');
  }
  if (!data.user) throw new ApiError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
  if (!isLibrarian(data.user.id, process.env.LIBRARIAN_USER_IDS)) {
    throw new ApiError(403, 'STAFF_REQUIRED', 'This account is not authorized to access LibraryHub.');
  }
  return data.user;
}

export function requireOrigin(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site' ||
    !allowsOrigin(request.headers.get('origin'), process.env.APP_ALLOWED_ORIGINS)) {
    throw new ApiError(403, 'ORIGIN_FORBIDDEN', 'This request origin is not allowed.');
  }
}
