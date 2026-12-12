import 'server-only';
import type { Page } from './schema';
import { ApiError, databaseError } from './errors';

type DatabaseResponse<T> = { data: T; error: null; status: number } |
  { data: null; error: { code: string; message: string }; status: number };
type CountedResponse<Row> = DatabaseResponse<Row[]> & { count: number | null };

export function unwrap<T>(response: DatabaseResponse<T>): T {
  if (response.error !== null) throw databaseError(response.error, response.status);
  return response.data;
}

export function requiredRow<T>(response: DatabaseResponse<T | null>): T {
  const row = unwrap(response);
  if (row === null) throw new ApiError(500, 'INTERNAL_ERROR', 'The database did not return a record.');
  return row;
}

export async function listPage<Row, Item>(
  { page, pageSize }: Page,
  fetchPage: (first: number, last: number) => PromiseLike<CountedResponse<Row>>,
  map: (row: Row) => Item,
) {
  const first = (page - 1) * pageSize;
  const response = await fetchPage(first, first + pageSize - 1);
  let rows: Row[];
  let total = response.count ?? 0;
  if (first && response.status === 416 && response.error?.code === 'PGRST103') {
    const firstPage = await fetchPage(0, 0);
    unwrap(firstPage);
    total = firstPage.count ?? 0;
    rows = [];
  } else {
    rows = unwrap(response);
  }
  return { data: rows.map(map), meta: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } };
}
