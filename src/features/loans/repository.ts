import 'server-only';
import type { z } from 'zod';
import { dataClient } from '@/lib/supabase/data';
import type { LoanDetailRow, LoanRow } from '@/lib/database.types';
import { listPage, requiredRow } from '@/lib/api/repository';
import type { Page } from '@/lib/api/schema';
import type { loanCreate, loanQuery } from './schema';

function loan(row: LoanRow) {
  return {
    id: row.id, bookId: row.book_id, borrowerId: row.borrower_id, borrowedAt: row.borrowed_at,
    dueDate: row.due_date, returnedAt: row.returned_at, createdAt: row.created_at,
  };
}

function loanDetail(row: LoanDetailRow) {
  return {
    ...loan(row), accessionCode: row.accession_code, title: row.title,
    memberCode: row.member_code, fullName: row.full_name, status: row.status,
  };
}

type LoanQuery = Page & Pick<z.output<typeof loanQuery>, 'status'> & { q?: string };

export async function listLoans(query: LoanQuery, scope?: { bookId?: string; borrowerId?: string }) {
  return listPage(query, (first, last) => dataClient().rpc('search_loans', {
    p_status: query.status, p_q: query.q, p_book_id: scope?.bookId, p_borrower_id: scope?.borrowerId,
  }, { count: 'exact' }).order('borrowed_at', { ascending: false }).order('id').range(first, last), loanDetail);
}

export async function borrowBook(input: z.output<typeof loanCreate>) {
  return loan(requiredRow(await dataClient().rpc('borrow_book', {
    p_book_id: input.bookId, p_borrower_id: input.borrowerId, p_due_date: input.dueDate,
  }).single()));
}

export async function returnBook(id: string) {
  return loan(requiredRow(await dataClient().rpc('return_book', { p_loan_id: id }).single()));
}
