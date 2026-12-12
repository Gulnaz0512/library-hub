import 'server-only';
import type { z } from 'zod';
import { dataClient } from '@/lib/supabase/data';
import type { BorrowerRow } from '@/lib/database.types';
import { listPage, requiredRow, unwrap } from '@/lib/api/repository';
import type { borrowerCreate, borrowerEdit, borrowerQuery } from './schema';

function borrower(row: BorrowerRow) {
  return {
    id: row.id, memberCode: row.member_code, fullName: row.full_name, email: row.email, phone: row.phone,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export async function listBorrowers(query: z.output<typeof borrowerQuery>) {
  return listPage(query, (first, last) => dataClient().rpc('search_borrowers', { p_q: query.q }, { count: 'exact' })
    .order('full_name').order('id').range(first, last), borrower);
}

export async function getBorrower(id: string) {
  const row = unwrap(await dataClient().from('borrowers').select('*').eq('id', id).maybeSingle());
  return row && borrower(row);
}

export async function addBorrower(input: z.output<typeof borrowerCreate>) {
  return borrower(requiredRow(await dataClient().from('borrowers').insert({
    member_code: input.memberCode, full_name: input.fullName, email: input.email, phone: input.phone,
  }).select('*').single()));
}

export async function changeBorrower(id: string, input: z.output<typeof borrowerEdit>) {
  const row = unwrap(await dataClient().from('borrowers').update({
    full_name: input.fullName, email: input.email, phone: input.phone,
  }).eq('id', id).select().maybeSingle());
  return row && borrower(row);
}
