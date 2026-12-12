import { borrowerEdit } from '@/features/borrowers/schema';
import { changeBorrower, getBorrower } from '@/features/borrowers/service';
import { jsonBody, librarianRoute, resourceId, result } from '@/lib/api/handler';

export const dynamic = 'force-dynamic';
export const GET = librarianRoute(async (_request, context) => result(await getBorrower(await resourceId(context))));
export const PATCH = librarianRoute(async (request, context) =>
  result(await changeBorrower(await resourceId(context), await jsonBody(request, borrowerEdit))));
