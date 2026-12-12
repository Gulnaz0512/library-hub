import { loanCreate, loanQuery } from '@/features/loans/schema';
import { borrowBook, listLoans } from '@/features/loans/service';
import { jsonBody, librarianRoute, listResult, query, result } from '@/lib/api/handler';

export const dynamic = 'force-dynamic';
export const GET = librarianRoute(async request => listResult(await listLoans(query(request, loanQuery))));
export const POST = librarianRoute(async request => result(await borrowBook(await jsonBody(request, loanCreate)), 201));
