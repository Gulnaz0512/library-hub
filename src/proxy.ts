import { NextResponse, type NextRequest } from 'next/server';
import { sessionClientFor } from '@/lib/supabase/session';

export async function proxy(request: NextRequest) {
  const written: Array<Parameters<ReturnType<typeof NextResponse.next>['cookies']['set']>> = [];
  if (request.cookies.has('lh-staff-session')) {
    try {
      const client = sessionClientFor({
        get: name => request.cookies.get(name),
        set: (name, value, options) => {
          if (options.maxAge === 0) request.cookies.delete(name);
          else request.cookies.set(name, value);
          written.push([name, value, options]);
        },
      });
      await client.auth.getUser();
    } catch {
      // The protected layout reports setup and verification errors.
    }
  }
  const response = NextResponse.next({ request });
  for (const item of written) response.cookies.set(...item);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export const config = { matcher: ['/login', '/dashboard/:path*', '/books/:path*', '/borrowers/:path*', '/loans/:path*'] };
