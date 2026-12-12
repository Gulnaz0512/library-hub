import { businessError } from '@/lib/api/errors';
import * as repository from './repository';
import { listLoans } from '@/features/loans/repository';
import type { Page } from '@/lib/api/schema';

export { listBooks, addBook, removeBook } from './repository';

export async function getBook(id: string) {
  const book = await repository.getBook(id);
  if (!book) throw businessError('BOOK_NOT_FOUND');
  return book;
}

export async function changeBook(id: string, changes: Parameters<typeof repository.changeBook>[1]) {
  const book = await repository.changeBook(id, changes);
  if (!book) throw businessError('BOOK_NOT_FOUND');
  return book;
}

export async function bookHistory(id: string, page: Page) {
  if (!await repository.bookExists(id)) throw businessError('BOOK_NOT_FOUND');
  return listLoans({ ...page, status: 'all' }, { bookId: id });
}
