export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fieldErrors?: Record<string, string[] | undefined>) {
    super(message);
  }
}

type ErrorInfo = [status: number, message: string];
const businessErrors: Record<string, ErrorInfo> = {
  BOOK_NOT_FOUND: [404, 'This book could not be found.'],
  BORROWER_NOT_FOUND: [404, 'This borrower could not be found.'],
  LOAN_NOT_FOUND: [404, 'This loan could not be found.'],
  BOOK_ARCHIVED: [409, 'This copy has been archived.'],
  BOOK_ALREADY_BORROWED: [409, 'This copy already has an active loan.'],
  BOOK_HAS_ACTIVE_LOAN: [409, 'Return this copy before deleting it.'],
  LOAN_ALREADY_RETURNED: [409, 'This loan has already been returned.'],
  ACCESSION_IMMUTABLE: [409, 'Accession codes cannot be changed.'],
  MEMBER_CODE_IMMUTABLE: [409, 'Member codes cannot be changed.'],
  INVALID_DUE_DATE: [422, 'Choose a due date between today and 90 days from today.'],
  PUBLICATION_YEAR_INVALID: [422, 'Publication year exceeds the allowed range.'],
  ACCESSION_DUPLICATE: [409, 'This accession code is already in use.'],
  MEMBER_CODE_DUPLICATE: [409, 'This member code is already in use.'],
};

export function businessError(code: string): ApiError {
  const [status, message] = businessErrors[code] ?? [500, 'The request could not be completed.'];
  return new ApiError(status, status === 500 ? 'INTERNAL_ERROR' : code, message);
}

export function databaseError(error: { code: string; message: string }, status?: number): ApiError {
  const known = businessErrors[error.message];
  if (known && error.code === 'LH' + known[0]) return businessError(error.message);
  if (error.code === '23505') {
    if (error.message.endsWith('"books_accession_code_key"')) return businessError('ACCESSION_DUPLICATE');
    if (error.message.endsWith('"borrowers_member_code_key"')) return businessError('MEMBER_CODE_DUPLICATE');
  }
  if (status === 0 || status === 502 || status === 503 || status === 504 || /^08/.test(error.code)) {
    return new ApiError(503, 'UPSTREAM_UNAVAILABLE', 'The database is temporarily unavailable.');
  }
  return new ApiError(500, 'INTERNAL_ERROR', 'The request could not be completed.');
}
