// Checked-in schema contract. Regenerate CLI output after changing the migration.
export type BookRow = {
  id: string; accession_code: string; title: string; author: string; publication_year: number;
  isbn: string | null; category: string | null; description: string | null; archived_at: string | null;
  created_at: string; updated_at: string;
};
export type BorrowerRow = {
  id: string; member_code: string; full_name: string; email: string | null; phone: string | null;
  created_at: string; updated_at: string;
};
export type LoanRow = {
  id: string; book_id: string; borrower_id: string; borrowed_at: string; due_date: string;
  returned_at: string | null; created_at: string;
};
export type CatalogRow = BookRow & { availability: 'available' | 'borrowed' };
export type LoanDetailRow = LoanRow & {
  accession_code: string; title: string; member_code: string; full_name: string;
  status: 'active' | 'overdue' | 'returned';
};
type Counts = { total_copies: number; available_copies: number; active_loans: number; overdue_loans: number; borrower_count: number };
type Relation<Row, Insert = never, Update = never> = { Row: Row; Insert: Insert; Update: Update; Relationships: [] };
type Fn<Args, Returns> = { Args: Args; Returns: Returns };
type NewBook = Pick<BookRow, 'accession_code' | 'title' | 'author' | 'publication_year' | 'isbn' | 'category' | 'description'>;
type NewBorrower = Pick<BorrowerRow, 'member_code' | 'full_name' | 'email' | 'phone'>;

export type Database = { public: {
  Tables: {
    books: Relation<BookRow, NewBook, Partial<Omit<NewBook, 'accession_code'>>>;
    borrowers: Relation<BorrowerRow, NewBorrower, Partial<Omit<NewBorrower, 'member_code'>>>;
    loans: Relation<LoanRow>;
  };
  Views: { book_catalog: Relation<CatalogRow>; loan_details: Relation<LoanDetailRow> };
  Functions: {
    search_books: Fn<{ p_q?: string; p_year?: number; p_availability?: string; p_category?: string }, CatalogRow[]>;
    search_borrowers: Fn<{ p_q?: string }, BorrowerRow[]>;
    search_loans: Fn<{ p_status?: string; p_q?: string; p_book_id?: string; p_borrower_id?: string }, LoanDetailRow[]>;
    dashboard_counts: Fn<Record<never, never>, Counts[]>;
    borrow_book: Fn<{ p_book_id: string; p_borrower_id: string; p_due_date?: string }, LoanRow>;
    return_book: Fn<{ p_loan_id: string }, LoanRow>;
    delete_book: Fn<{ p_book_id: string }, { id: string; mode: 'deleted' | 'archived' }[]>;
  };
  Enums: Record<never, never>;
  CompositeTypes: Record<never, never>;
} };
