import { dashboard } from '@/features/dashboard/repository';
import { librarianRoute, result } from '@/lib/api/handler';

export const dynamic = 'force-dynamic';
export const GET = librarianRoute(async () => result(await dashboard()));
