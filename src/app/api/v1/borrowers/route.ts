import { borrowerCreate, borrowerQuery } from '@/features/borrowers/schema';
import { addBorrower, listBorrowers } from '@/features/borrowers/service';
import { jsonBody, librarianRoute, listResult, query, result } from '@/lib/api/handler';

export const dynamic = 'force-dynamic';
export const GET = librarianRoute(async request => listResult(await listBorrowers(query(request, borrowerQuery))));
export const POST = librarianRoute(async request => {
  const borrower = await addBorrower(await jsonBody(request, borrowerCreate));
  return result(borrower, 201, '/api/v1/borrowers/' + borrower.id);
});
