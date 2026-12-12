import 'server-only';
import type { z } from 'zod';
import { dataClient } from '@/lib/supabase/data';
import type { BookRow, CatalogRow } from '@/lib/database.types';
import { listPage, requiredRow, unwrap } from '@/lib/api/repository';
import type { bookCreate, bookEdit, bookQuery } from './schema';

type CatalogQuery = z.output<typeof bookQuery>;

function book(row: CatalogRow) {
  return {
    id: row.id, accessionCode: row.accession_code, title: row.title, author: row.author,
    publicationYear: row.publication_year, isbn: row.isbn, category: row.category, description: row.description,
    availability: row.availability, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

export async function listBooks(query: CatalogQuery) {
  const orders = { title: 'title', 'title-desc': 'title', newest: 'created_at', year: 'publication_year' } as const;
  return listPage(query, (first, last) => dataClient().rpc('search_books', {
    p_q: query.q, p_year: query.year, p_availability: query.availability === 'all' ? undefined : query.availability,
    p_category: query.category,
  }, { count: 'exact' })
    .order(orders[query.sort], { ascending: !['title-desc', 'newest'].includes(query.sort) })
    .order('id').range(first, last), book);
}

export async function getBook(id: string) {
  const row = unwrap(await dataClient().from('book_catalog').select('*').eq('id', id).maybeSingle());
  return row && book(row);
}

export async function bookExists(id: string) {
  return !!unwrap(await dataClient().from('books').select('id').eq('id', id).maybeSingle());
}

export async function addBook(input: z.output<typeof bookCreate>) {
  const row = requiredRow<BookRow>(await dataClient().from('books').insert({
    accession_code: input.accessionCode, title: input.title, author: input.author,
    publication_year: input.publicationYear, isbn: input.isbn, category: input.category, description: input.description,
  }).select('*').single());
  return book({ ...row, availability: 'available' });
}

export async function changeBook(id: string, input: z.output<typeof bookEdit>) {
  const matched = unwrap(await dataClient().from('books').update({
    title: input.title, author: input.author, publication_year: input.publicationYear,
    isbn: input.isbn, category: input.category, description: input.description,
  }).eq('id', id).is('archived_at', null).select('id').maybeSingle());
  return matched && getBook(id);
}

export async function removeBook(id: string) {
  return requiredRow(await dataClient().rpc('delete_book', { p_book_id: id }).single());
}
