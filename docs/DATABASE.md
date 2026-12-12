# PostgreSQL schema and circulation

The versioned migration in [supabase/migrations](../supabase/migrations) is authoritative. One physical copy per book row makes availability a fact derived from circulation. The current title and borrower name appear in history, so edits also change historical labels.

```mermaid
erDiagram
  BOOKS ||--o{ LOANS : has
  BORROWERS ||--o{ LOANS : borrows
  BOOKS {
    uuid id PK
    text accession_code UK
    text title
    text author
    int publication_year
    text isbn
    text category
    text description
    timestamptz archived_at
    timestamptz created_at
    timestamptz updated_at
  }
  BORROWERS {
    uuid id PK
    text member_code UK
    text full_name
    text email
    text phone
    timestamptz created_at
    timestamptz updated_at
  }
  LOANS {
    uuid id PK
    uuid book_id FK
    uuid borrower_id FK
    timestamptz borrowed_at
    date due_date
    timestamptz returned_at
    timestamptz created_at
  }
```

The editable [DBML](database.dbml) models the same relations. PostgreSQL triggers normalize invariants by rejecting unexpected code or year changes and maintaining update timestamps. The API trims and normalizes submitted data and verifies ISBN checksums and optional email or phone formats. PostgreSQL checks normalized ISBN shape and rejects invalid core fields and relationships.

- `borrow_book` locks the copy, checks archive state and borrower existence, computes the due date from the recorded Baku business day, and inserts within one transaction. The unique index `uq_loans_one_active_per_book` independently forbids any second null-returned loan.
- `return_book` resolves the copy and locks copy then loan. It checks transactionally for a previous return. The generated timestamp is constrained to follow borrowing.
- `delete_book` also locks copy first, rejects active loans, archives historical copies and physically removes copies with zero loans. Restrictive foreign keys preserve history.
- Search functions take literal values as parameters and match with `strpos(lower(...))`. Wildcards and PostgREST filter grammar are never interpreted as search syntax. A stable ID tie-breaker follows each configured sort. PostgREST places limits and offsets on result sets.
- `book_catalog` omits archived rows and derives availability. `loan_details` joins both foreign keys. The dashboard returns metrics from one statement snapshot.
- Tables enable RLS. Table and view grants, plus RPC execution, are revoked for `anon` and `authenticated`. Views and functions use invoker rights and the server client uses the narrowly granted service role. The ordinary browser session has no direct Data API access.

Transaction-stable date logic drives read status. Circulation uses the post-lock clock when borrowing so crossing midnight while queued yields the correct business date. The returned date check uses the stored borrowing event, which preserves historic integrity.
