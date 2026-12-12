import { bookCreate, bookQuery } from '@/features/books/schema';
import { addBook, listBooks } from '@/features/books/service';
import { jsonBody, librarianRoute, listResult, query, result } from '@/lib/api/handler';

export const dynamic = 'force-dynamic';
export const GET = librarianRoute(async request => listResult(await listBooks(query(request, bookQuery))));
export const POST = librarianRoute(async request => {
  const book = await addBook(await jsonBody(request, bookCreate));
  return result(book, 201, '/api/v1/books/' + book.id);
});
