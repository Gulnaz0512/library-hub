import { borrowerHistory } from '@/features/borrowers/service';
import { librarianRoute, listResult, query, resourceId } from '@/lib/api/handler';
import { historyQuery } from '@/lib/api/schema';

export const dynamic = 'force-dynamic';
export const GET = librarianRoute(async (request, context) =>
  listResult(await borrowerHistory(await resourceId(context), query(request, historyQuery))));
