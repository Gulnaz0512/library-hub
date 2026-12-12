import { emptyBody } from '@/features/loans/schema';
import { returnBook } from '@/features/loans/service';
import { jsonBody, librarianRoute, resourceId, result } from '@/lib/api/handler';

export const dynamic = 'force-dynamic';
export const POST = librarianRoute(async (request, context) => {
  const id = await resourceId(context);
  await jsonBody(request, emptyBody, true);
  return result(await returnBook(id));
});
