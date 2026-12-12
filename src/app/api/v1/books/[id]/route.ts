import { bookEdit } from '@/features/books/schema';
import { changeBook, getBook, removeBook } from '@/features/books/service';
import { jsonBody, librarianRoute, resourceId, result } from '@/lib/api/handler';

export const dynamic = 'force-dynamic';
export const GET = librarianRoute(async (_request, context) => result(await getBook(await resourceId(context))));
export const PATCH = librarianRoute(async (request, context) =>
  result(await changeBook(await resourceId(context), await jsonBody(request, bookEdit))));
export const DELETE = librarianRoute(async (_request, context) => result(await removeBook(await resourceId(context))));
