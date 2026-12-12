import { bookHistory } from '@/features/books/service';
import { librarianRoute, listResult, query, resourceId } from '@/lib/api/handler';
import { historyQuery } from '@/lib/api/schema';

export const dynamic = 'force-dynamic';
export const GET = librarianRoute(async (request, context) =>
  listResult(await bookHistory(await resourceId(context), query(request, historyQuery))));
