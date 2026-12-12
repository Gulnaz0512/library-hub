import { z } from 'zod';
import { identifier, optionalText, pagination, searchText } from '@/lib/api/schema';

const editable = {
  fullName: z.string().trim().min(1).max(160),
  email: optionalText(254).refine(value => value === null || value === undefined || z.email().safeParse(value).success, 'Enter a valid email address.'),
  phone: optionalText(30).refine(value => value === null || value === undefined || /^\+?[0-9 ()-]{3,30}$/.test(value) && /\d/.test(value), 'Enter a valid phone number.'),
};
export const borrowerCreate = z.strictObject({ memberCode: identifier, ...editable });
export const borrowerEdit = z.strictObject(editable).partial().refine(value => Object.keys(value).length > 0, 'Provide a field to update.');
export const borrowerQuery = z.strictObject({ ...pagination, q: searchText });
