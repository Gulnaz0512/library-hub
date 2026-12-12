import { z } from 'zod';
import { pagination, searchText } from '@/lib/api/schema';

export const loanCreate = z.strictObject({ bookId: z.uuid(), borrowerId: z.uuid(), dueDate: z.iso.date().optional() });
export const loanQuery = z.strictObject({
  ...pagination, status: z.enum(['active', 'overdue', 'returned', 'all']).default('active'), q: searchText,
});
export const emptyBody = z.strictObject({});
