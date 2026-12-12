import { businessError } from '@/lib/api/errors';
import * as repository from './repository';
import { listLoans } from '@/features/loans/repository';
import type { Page } from '@/lib/api/schema';

export { listBorrowers, addBorrower } from './repository';

export async function getBorrower(id: string) {
  const borrower = await repository.getBorrower(id);
  if (!borrower) throw businessError('BORROWER_NOT_FOUND');
  return borrower;
}

export async function changeBorrower(id: string, changes: Parameters<typeof repository.changeBorrower>[1]) {
  const borrower = await repository.changeBorrower(id, changes);
  if (!borrower) throw businessError('BORROWER_NOT_FOUND');
  return borrower;
}

export async function borrowerHistory(id: string, page: Page) {
  await getBorrower(id);
  return listLoans({ ...page, status: 'all' }, { borrowerId: id });
}
