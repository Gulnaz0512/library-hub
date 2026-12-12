import { addDays, businessDate } from '@/lib/dates';
import { businessError } from '@/lib/api/errors';
import * as repository from './repository';

export { listLoans, returnBook } from './repository';

export function validateDueDate(dueDate: string | undefined, today = businessDate()) {
  if (dueDate && (dueDate < today || dueDate > addDays(today, 90))) throw businessError('INVALID_DUE_DATE');
}

export async function borrowBook(input: Parameters<typeof repository.borrowBook>[0]) {
  validateDueDate(input.dueDate);
  return repository.borrowBook(input);
}
