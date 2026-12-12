import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { verifiedStaff } from '@/lib/auth/guard';
import { ApiError } from '@/lib/api/errors';
import { Workspace } from '@/components/workspace';

export const dynamic = 'force-dynamic';

export default async function LibraryLayout({ children }: { children: ReactNode }) {
  try { await verifiedStaff(true); }
  catch (error) { redirect(error instanceof ApiError && error.status < 500 ? '/login' : '/login?notice=unavailable'); }
  return <Workspace>{children}</Workspace>;
}
