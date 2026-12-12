import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { addDays, businessDate, currentPublicationYear, loanStatus } from '@/lib/dates';
import { allowsOrigin, isLibrarian, safeReturnPath } from '@/lib/auth/policy';
import { databaseError } from '@/lib/api/errors';
import { bookCreate, bookEdit, bookQuery } from '@/features/books/schema';
import { borrowerCreate, borrowerEdit } from '@/features/borrowers/schema';
import { loanCreate } from '@/features/loans/schema';

const call = vi.hoisted(() => vi.fn());
vi.mock('@/features/loans/repository', () => ({ borrowBook: call }));
import { borrowBook, validateDueDate } from '@/features/loans/service';

const book = { accessionCode: ' h-101 ', title: ' The Orchard ', author: ' Ada Vale ', publicationYear: 2001 };
const id = 'aff8016f-0b6e-4c94-bc4f-e9fe7701a07e';

describe('book schemas', () => {
  it('normalizes codes, text and both ISBN formats', () => {
    expect(bookCreate.parse({ ...book, isbn: '0-8044-2957-x' })).toMatchObject({ accessionCode: 'H-101', title: 'The Orchard', isbn: '080442957X', category: null });
    expect(bookCreate.parse({ ...book, isbn: '978-0-306-40615-7' }).isbn).toBe('9780306406157');
  });

  it('rejects invalid ISBN, required fields, unknown properties and year boundaries', () => {
    for (const changes of [{ isbn: '9780306406158' }, { title: ' ' }, { author: '' }, { publicationYear: 0 }, { publicationYear: currentPublicationYear() + 1 }, { archivedAt: null }]) {
      expect(bookCreate.safeParse({ ...book, ...changes }).success).toBe(false);
    }
    expect(bookCreate.safeParse({ ...book, publicationYear: currentPublicationYear() }).success).toBe(true);
  });

  it('preserves omitted PATCH fields and allows explicit clearing', () => {
    expect(bookEdit.parse({ title: ' Changed ' })).toEqual({ title: 'Changed' });
    expect(bookEdit.parse({ category: null, isbn: '' })).toEqual({ category: null, isbn: null });
    expect(bookEdit.safeParse({}).success).toBe(false);
    expect(bookEdit.safeParse({ accessionCode: 'OTHER' }).success).toBe(false);
  });

  it('enforces pagination and whitelisted sorting', () => {
    expect(bookQuery.parse({})).toMatchObject({ page: 1, pageSize: 20, sort: 'title' });
    expect(bookQuery.parse({ year: '2020', page: '2', pageSize: '100' })).toMatchObject({ year: 2020, page: 2, pageSize: 100 });
    for (const query of [{ page: '0' }, { pageSize: '101' }, { page: '1.2' }, { sort: 'updated_at' }, { q: 'a'.repeat(121) }]) {
      expect(bookQuery.safeParse(query).success).toBe(false);
    }
  });
});

describe('borrower schemas', () => {
  it('normalizes optional contacts and forbids editable identifiers', () => {
    expect(borrowerCreate.parse({ fullName: ' Iona Reed ', memberCode: ' m-1 ' })).toEqual({
      fullName: 'Iona Reed', memberCode: 'M-1', email: null, phone: null,
    });
    expect(borrowerEdit.parse({ fullName: ' Iona ' })).toEqual({ fullName: 'Iona' });
    expect(borrowerEdit.safeParse({ memberCode: 'M-2' }).success).toBe(false);
  });

  it('accepts optional contact formats and rejects invalid values', () => {
    expect(borrowerEdit.parse({ email: 'iona@example.invalid', phone: '+994 (50) 123-45-67' })).toEqual({
      email: 'iona@example.invalid', phone: '+994 (50) 123-45-67',
    });
    expect(borrowerEdit.safeParse({ email: 'no-address' }).success).toBe(false);
    expect(borrowerEdit.safeParse({ phone: '---' }).success).toBe(false);
  });
});

describe('business time and circulation', () => {
  it('switches calendar days at midnight in Baku and handles leap days', () => {
    expect(businessDate(new Date('2026-12-11T19:59:59Z'))).toBe('2026-12-11');
    expect(businessDate(new Date('2026-12-11T20:00:00Z'))).toBe('2026-12-12');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('derives overdue status after the due day and prioritizes returns', () => {
    expect(loanStatus(null, '2026-12-12', '2026-12-12')).toBe('active');
    expect(loanStatus(null, '2026-12-11', '2026-12-12')).toBe('overdue');
    expect(loanStatus('2026-12-11T10:00:00Z', '2026-12-10', '2026-12-12')).toBe('returned');
  });

  it('checks canonical dates and UUIDs', () => {
    expect(loanCreate.safeParse({ borrowerId: id, bookId: 'bad' }).success).toBe(false);
    expect(loanCreate.safeParse({ borrowerId: id, bookId: id, dueDate: '2026-02-30' }).success).toBe(false);
    expect(z.uuid().safeParse(id).success).toBe(true);
  });

  it('permits same-day and day-90 loans and rejects dates outside the window', () => {
    expect(() => validateDueDate('2026-12-12', '2026-12-12')).not.toThrow();
    expect(() => validateDueDate('2027-03-12', '2026-12-12')).not.toThrow();
    expect(() => validateDueDate('2027-03-13', '2026-12-12')).toThrow();
    expect(() => validateDueDate('2026-12-11', '2026-12-12')).toThrow();
  });

  it('passes valid loans to the repository and rejects invalid due dates before persistence', async () => {
    const input = { bookId: id, borrowerId: id };
    call.mockResolvedValueOnce({ id });
    await expect(borrowBook(input)).resolves.toEqual({ id });
    await expect(borrowBook({ ...input, dueDate: '2000-01-01' })).rejects.toMatchObject({ code: 'INVALID_DUE_DATE' });
    expect(call).toHaveBeenCalledOnce();
    expect(call).toHaveBeenCalledWith(input);
  });
});

describe('security and error contracts', () => {
  it('uses exact, fully valid allowlists', () => {
    expect(isLibrarian(id, id.toUpperCase())).toBe(true);
    expect(isLibrarian(id, id + ',')).toBe(false);
    expect(isLibrarian(id, undefined)).toBe(false);
    expect(isLibrarian('aff8016f', id)).toBe(false);
  });

  it('requires an exact origin and safe local redirect path', () => {
    expect(allowsOrigin('http://localhost:3000', 'http://localhost:3000,https://library.example')).toBe(true);
    expect(allowsOrigin(null, 'http://localhost:3000')).toBe(false);
    expect(allowsOrigin('http://localhost:3000.example', 'http://localhost:3000')).toBe(false);
    expect(allowsOrigin('http://localhost:3000', 'http://localhost:3000,invalid')).toBe(false);
    expect(safeReturnPath('/loans?lend=1')).toBe('/loans?lend=1');
    for (const url of ['//example.com', '/loans/../../login', '/loans/%2e%2e/login', '/loans/\\example.com']) {
      expect(safeReturnPath(url)).toBe('/dashboard');
    }
  });

  it('only reveals recognized database errors and handles transient failures', () => {
    expect(databaseError({ code: 'LH409', message: 'BOOK_ALREADY_BORROWED' })).toMatchObject({ status: 409, code: 'BOOK_ALREADY_BORROWED' });
    expect(databaseError({ code: '23505', message: 'duplicate key value violates unique constraint "books_accession_code_key"' })).toMatchObject({ status: 409, code: 'ACCESSION_DUPLICATE' });
    expect(databaseError({ code: 'P0001', message: 'BOOK_ALREADY_BORROWED' })).toMatchObject({ status: 500, code: 'INTERNAL_ERROR' });
    expect(databaseError({ code: 'XX000', message: 'private table failure' }).message).not.toContain('private');
    expect(databaseError({ code: '08006', message: 'connection failure' }).status).toBe(503);
  });
});
