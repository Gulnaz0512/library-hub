import { z } from 'zod';
import { currentPublicationYear } from '@/lib/dates';
import { identifier, optionalText, pagination, searchText } from '@/lib/api/schema';

function isbnChecksum(value: string): boolean {
  if (/^\d{9}[0-9X]$/.test(value)) {
    return [...value].reduce((sum, digit, index) => sum + (digit === 'X' ? 10 : Number(digit)) * (10 - index), 0) % 11 === 0;
  }
  return /^\d{13}$/.test(value) && [...value].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0) % 10 === 0;
}

const year = z.number().int().min(1).refine(value => value <= currentPublicationYear(), 'Publication year exceeds the allowed range.');
const editable = {
  title: z.string().trim().min(1).max(200),
  author: z.string().trim().min(1).max(160),
  publicationYear: year,
  isbn: z.string().max(40).nullable().optional()
    .transform(value => value?.replace(/[\s-]/g, '').toUpperCase() || null)
    .refine(value => value === null || isbnChecksum(value), 'Enter a valid ISBN-10 or ISBN-13.'),
  category: optionalText(80),
  description: optionalText(2000),
};

export const bookCreate = z.strictObject({ accessionCode: identifier, ...editable });
export const bookEdit = z.strictObject(editable).partial().refine(value => Object.keys(value).length > 0, 'Provide a field to update.');
export const bookQuery = z.strictObject({
  ...pagination, q: searchText,
  year: z.string().regex(/^\d{1,4}$/).transform(Number).pipe(year).optional(),
  availability: z.enum(['all', 'available', 'borrowed']).default('all'),
  category: z.string().trim().min(1).max(80).optional(),
  sort: z.enum(['title', 'title-desc', 'newest', 'year']).default('title'),
});
