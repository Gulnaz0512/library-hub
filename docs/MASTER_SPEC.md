# LibraryHub — Codex Master Implementation Prompt

**Project:** IT 371 Mini Project — Library Book Manager  
**Delivery:** Full-stack, local-first, deployment-ready application  
**Repository:** `libraryhub` (one local Git repository)  
**Audience:** Four university students; instructor will question each member about any part of the implementation.  
**Working language:** English for code, UI, commit messages and formal documentation; explain implementation and blockers in Azerbaijani to the project owner.  
**Status of this specification:** implementation brief, not a claim that anything has already been built or tested.

---

## 0. Instructions to Codex — execute, do not merely advise

Act as a senior full-stack engineer, software architect, database engineer, QA engineer and technical writer. Build this application from an empty or explicitly selected workspace through a verified local release. Use the terminal and filesystem; write the actual application, migrations, tests, documentation and local Git history. Do not simply return code samples or a plan. This file is the baseline specification. Preserve its business rules. Make the smallest maintainable decisions for unspecified details and record them in `docs/DECISIONS.md`.

1. Inspect the current directory, existing Git status, local toolchain, available instructions (`AGENTS.md`), installed skills and permissions. Never overwrite unrelated files. If the workspace is empty, initialize here (or create `libraryhub/` if the workspace is a parent directory). Do not nest a repository inside another repository. If an unrelated repo exists, use a separate sibling/new folder where permitted. If this file is already present, retain it as `docs/MASTER_SPEC.md` when practical.
2. Verify current official framework documentation and supported stable Node.js LTS/Next.js/Supabase versions before installing. Pin a supported Node major and dependencies via lockfile. Avoid beta/canary, unnecessary upgrades and incompatible packages. Use npm and TypeScript strict mode. Do not invent version numbers or tool results.
3. Work phase by phase; implement, run checks, review changes, update the phase log, commit locally, then proceed. Do not stop to request approval after each successful phase. Only request owner action when essential credentials, permissions or an ambiguous destructive action block progress. Continue all independent work first.
4. **Do not create a GitHub repository, add a remote, push, open pull requests, provision cloud resources or deploy to Vercel yet.** The owner will create the repository and perform/authorize cloud steps after local completion. No paid products, no account creation, no broad permissions, no production migrations or remote resets.
5. Never fabricate passing tests, screenshots, PRs, authors, contribution history or AI prompts. Do not impersonate teammates, backdate commits, change global Git configuration, use dummy author emails or claim other students wrote code. Use the existing real Git identity; if absent, ask for it and continue non-commit work. Report exactly what remains incomplete.
6. Do not use live personal data. Use clearly fictional demo books and borrowers. Never commit credentials, `.env*` values, cookies, auth tokens, database dumps, screenshots with secrets or provider admin credentials. `.env.example` contains placeholders only.
7. Treat this as a learning-oriented product. Prefer understandable modules and small functions over sophisticated patterns. Avoid microservices, custom DI containers, queues, Redis, payment systems, multi-tenancy, external book APIs and AI features in the application. AI is a development aid, not an app requirement.
8. Maintain `docs/IMPLEMENTATION_LOG.md` with actual phase work, commands run, real outcomes, known defects, next steps and previous phase commit refs (do not try to put a commit's own SHA inside itself). Keep `AGENTS.md` short with architecture, commands, invariants and Git rules so future agents can continue.

### Definition of delivery

Deliver working code and local Git history, a reproducible local database, runnable tests, a polished UI, API documentation, teacher-ready BRD PDF with editable source, truthful AI usage report, team contribution plan and a cloud deployment runbook. Local delivery and cloud deployment are separate milestones; do not call a local-only release deployed or claim four-member collaboration happened before it actually does.

## 1. Business context and scope

LibraryHub is a small single-library management application for a librarian to catalog physical books, register borrowers, lend and return books, and view current and overdue loans. A librarian is the operator; a borrower is a record, **not** an application account. No public self-registration or borrower portal. Staff authentication is a safety enhancement for later internet deployment, not an instructor requirement.

### Instructor traceability

| ID | Instructor requirement | Implementation/evidence |
|---|---|---|
| C-01 | Add, edit, delete and search books by title, author, year | Catalog UI + REST API + tests (FR-01/02) |
| C-02 | Borrow and return a book | Circulation UI + database RPCs + tests (FR-04/05) |
| C-03 | A book cannot be borrowed twice simultaneously | Partial unique index, row locks, concurrent database/API tests (FR-04) |
| C-04 | List borrowed books and who has them | Active loans UI and API (FR-06) |
| C-05 | One shared repository, each student has own account, branches, commits, PRs | Local repo now; actual GitHub collaboration later, contribution guide and checklist |
| C-06 | BRD, functional requirements, user stories, acceptance criteria | `docs/BRD.md` + `docs/BRD.pdf` |
| X-01 | Clean code and modular architecture | Feature modules, validation, service/repository separation |
| X-02 | Unit tests | Vitest plus integration/database/E2E tests |
| X-03 | AI usage report | `docs/AI_USAGE_REPORT.md` with actual human/AI contributions |
| X-04 | Full stack and real database | Next.js REST API + Supabase PostgreSQL |
| X-05 | Online deployment | Deployment runbook; only verified after owner's later authorization |

### Priorities

- P0 (core): catalog CRUD/search, borrowers, borrowing, returning, active loans, persistence, integrity, local runnable app.
- P1 (extras): authentication and server-side authorization (mandatory before online exposure), dashboard, overdue/due dates, history, pagination, polished UI, testing, docs, CI.
- P2 (optional only after P0/P1 pass): safe CSV export of active loans and theme switch if genuinely useful. No scope creep. Do not sacrifice core or handoff for optional features.

### Explicit assumptions

- One row in `books` is one physical copy. Two copies of the same title are two rows with different accession codes. ISBN is optional and non-unique. This avoids a separate edition/copy subsystem while preserving correct availability.
- Single library, a single operator role (librarian), optionally multiple allowlisted staff users. No student login, reservations, fines, payment, email notifications, barcode scanner or inventory purchasing.
- Default loan period: 14 calendar days. Maximum loan period: 90 calendar days. Allow librarian to select due date; use Asia/Baku as the business timezone. Persist timestamps as UTC `timestamptz`, due date as SQL `date`; overdue starts after the due date ends in Asia/Baku. Server and database rules use the same business-day definition.
- English UI and documentation; all UI dates are unambiguous and user-friendly. Choose a professional neutral design. No external image dependency or invented student/instructor identities.

## 2. Technology and deployment architecture

| Layer | Choice |
|---|---|
| Language | TypeScript (strict) + SQL |
| Application | Next.js stable App Router, React, Node.js runtime |
| Frontend | Tailwind CSS, shadcn/ui (only used components), Lucide icons, React Hook Form, Zod, TanStack Query for interactive data |
| Backend | Next.js Route Handlers under `/api/v1`, module services/repositories, standardized API errors |
| Database | Supabase PostgreSQL, version-controlled SQL migrations, generated TS DB types, `@supabase/supabase-js` |
| Auth | Supabase Auth email/password; `@supabase/ssr` for cookie/session integration; server-enforced staff allowlist |
| Testing | Vitest, React Testing Library if needed, pgTAP, Playwright |
| Tooling | npm, ESLint, TypeScript, Git, GitHub Actions, OpenAPI 3.1 |
| Hosting | One Vercel project for frontend + API, Supabase Free project for PostgreSQL/Auth (later) |

Use one Next.js project, not two separate frontend/backend repos. Separate the concerns by directories. Route handlers use Node runtime, short-lived stateless requests and HTTP-based Supabase SDK; do not run a permanently listening Express server, background worker or long-running process on Vercel. No runtime local disk persistence. No cross-origin CORS configuration is needed; browser fetches relative same-origin `/api/v1/...`. Use explicit dynamic/no-store semantics for private API responses, no shared caching of user data. Static assets may cache normally.

```mermaid
flowchart LR
  U[Librarian browser] --> UI[Next.js React UI]
  UI -->|Same-origin HTTP JSON| API[Next.js REST route handlers]
  API --> A[Session validation + staff authorization]
  A --> S[Feature services and Zod validation]
  S --> R[Server-only repositories]
  R -->|Supabase SDK / SQL RPC| DB[(Supabase PostgreSQL)]
  A --> AUTH[Supabase Auth]
  subgraph Vercel deployment
    UI
    API
    A
    S
    R
  end
```

Keep API logic accessible via Postman/Swagger with authenticated cookies (document how to obtain a legitimate local session and use its cookie jar without exposing it). No service key in Swagger, clients, generated bundles or examples. Do not add Java, NestJS, Express, Prisma or a second ORM unless the owner changes the spec. Supabase SQL migrations are the schema source of truth. Use SQL RPC for atomic multi-step operations; don't emulate a transaction with multiple HTTP requests.

### Suggested folder layout

```text
libraryhub/
  src/
    app/
      (auth)/login/page.tsx
      (library)/layout.tsx
      (library)/dashboard/page.tsx
      (library)/books/page.tsx
      (library)/books/[id]/page.tsx
      (library)/borrowers/page.tsx
      (library)/borrowers/[id]/page.tsx
      (library)/loans/page.tsx
      api/v1/health/route.ts
      api/v1/books/.../route.ts
      api/v1/borrowers/.../route.ts
      api/v1/loans/.../route.ts
      api/v1/dashboard/route.ts
      layout.tsx
      page.tsx
    components/ui/             # minimal reusable primitives
    components/layout/         # sidebar, topbar, navigation
    features/
      books/                   # schemas, types, service, repository, UI
      borrowers/
      loans/
      dashboard/
      auth/
    lib/
      supabase/                # separate session and privileged clients
      api/                     # error mapping, handler helpers, envelopes
      auth/                    # requireLibrarian, origin guard
      dates/                   # business timezone utilities
      env/                     # split server-only/public configuration
    types/database.generated.ts
  supabase/
    config.toml
    migrations/
    seed.sql                   # fictional local demo data only
    tests/
  tests/unit/
  tests/integration/
  tests/e2e/
  scripts/                     # demo user, DB checks, PDF export, smoke
  docs/
    MASTER_SPEC.md
    BRD.md
    BRD.pdf
    ARCHITECTURE.md
    DATABASE.md
    API.md
    openapi.yaml
    DECISIONS.md
    IMPLEMENTATION_LOG.md
    TEST_REPORT.md
    AI_USAGE_REPORT.md
    TEAM_WORKFLOW.md
    DEPLOYMENT.md
    DEMO_GUIDE.md
    STUDY_GUIDE.md
  .github/workflows/ci.yml
  .github/pull_request_template.md
  .env.example
  .gitignore
  AGENTS.md
  README.md
  package.json
  package-lock.json
```

Adapt paths to framework conventions but keep boundaries. Server-only repository code must never be imported into a client component, including transitively via barrel files. Shared schemas/types must not import server dependencies. Do not add empty folders or placeholder modules just to match a diagram.

## 3. Database design (authoritative business model)

Use three core tables in `public`, UUID primary keys, FK constraints and indexes. Generate types after migrations. Use explicit grants (do not assume platform defaults). Enable RLS on every app table, revoke direct data/RPC access from `anon` and `authenticated`, and intentionally use a privileged server-only SDK client for app data after staff authorization. Authentication uses a separate session client and does not imply direct database access. The service-role/secret bypasses RLS, so route authorization is critical. Never add permissive RLS policies merely to make tests pass.

### 3.1 `books`

| Column | PostgreSQL type | Constraints / meaning |
|---|---|---|
| id | uuid | PK, default gen_random_uuid() |
| accession_code | text | NOT NULL, unique, normalized uppercase, length 1–40, stable copy identifier |
| title | text | NOT NULL, trimmed length 1–200 |
| author | text | NOT NULL, trimmed length 1–160 |
| publication_year | integer | NOT NULL, 1 through current business year + 1 (DB validation and app schema); document historical book assumptions |
| isbn | text | nullable, normalize hyphens/spaces; 10 or 13 valid characters and checksum if supplied; not unique |
| category | text | nullable, trimmed max 80 |
| description | text | nullable, max 2000 |
| archived_at | timestamptz | nullable, marks catalog deletion when history exists |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, updated by DB trigger |

Do not store `available`, `borrowed` or a duplicate status column. Availability is derived: archived if archived_at exists; otherwise borrowed if an active loan exists; otherwise available. Do not mutate accession code once a loan history exists (enforce with trigger or locked edit RPC; simplest alternative: make it immutable after creation for all books). Choose immutable after creation and show read-only on edit.

### 3.2 `borrowers`

| Column | PostgreSQL type | Constraints / meaning |
|---|---|---|
| id | uuid | PK, default gen_random_uuid() |
| member_code | text | NOT NULL, unique, normalized uppercase, 1–40 |
| full_name | text | NOT NULL, trimmed 1–160 |
| email | text | nullable, max 254, validate format in API |
| phone | text | nullable, max 30, basic format validation in API |
| created_at | timestamptz | NOT NULL, default now() |
| updated_at | timestamptz | NOT NULL, updated by DB trigger |

Borrower names need not be unique. Do not require email or phone. Borrower records can be added, read and edited. No borrower deletion/deactivation in initial scope; history remains intact. `member_code` immutable after creation. Use fictional data only in demo deployment.

### 3.3 `loans`

| Column | PostgreSQL type | Constraints / meaning |
|---|---|---|
| id | uuid | PK, default gen_random_uuid() |
| book_id | uuid | NOT NULL, FK books(id) ON DELETE RESTRICT |
| borrower_id | uuid | NOT NULL, FK borrowers(id) ON DELETE RESTRICT |
| borrowed_at | timestamptz | NOT NULL, default now(), server/database controlled |
| due_date | date | NOT NULL, local business date |
| returned_at | timestamptz | nullable, set by database on return |
| created_at | timestamptz | NOT NULL, default now() |

Checks: returned_at IS NULL OR returned_at >= borrowed_at; due_date is between Asia/Baku local borrowed date and that date + 90 days, inclusive. SQL comparisons based on `borrowed_at`, not current time, for historic rows. Return does not create another loan record. No stored loan status: ACTIVE when returned_at is null and due_date >= business today, OVERDUE when null and due_date < today, RETURNED otherwise. An overdue loan is still active for the one-copy rule.

### 3.4 Critical database invariants

```sql
-- Put this in a real migration. This is an example of the required invariant.
CREATE UNIQUE INDEX uq_loans_one_active_per_book
  ON public.loans (book_id)
  WHERE returned_at IS NULL;

CREATE INDEX ix_loans_borrower ON public.loans (borrower_id);
CREATE INDEX ix_loans_book_history ON public.loans (book_id, borrowed_at DESC);
CREATE INDEX ix_loans_active_due ON public.loans (due_date)
  WHERE returned_at IS NULL;
CREATE INDEX ix_loans_borrowed_at ON public.loans (borrowed_at DESC);
CREATE INDEX ix_books_catalog_year ON public.books (publication_year)
  WHERE archived_at IS NULL;
```

Also add appropriate indexes for stable pagination/order and common filters when justified; no needless indexing. For small data use safe case-insensitive title/author search (optional pg_trgm only if justified and verified). Escape `%`, `_`, backslashes and PostgREST filter grammar or use parameterized search RPC; never concatenate user input into raw SQL or raw `.or()` syntax. Use bounded page size and deterministic sort with ID tie-breaker. Publication year validation should not use a moving date in a permanent CHECK; use static minimum and DB trigger for current-year upper bound. Document noncritical API-only format checks. Create update timestamp and immutable identifier triggers. Database constraints, not just UI disabled buttons, enforce important rules.

### 3.5 Atomic operations (SQL RPCs)

Use `SECURITY INVOKER`, schema-qualified object names, fixed safe search path, no dynamic SQL, revoke function EXECUTE from PUBLIC/anon/authenticated and explicitly grant only service_role. Explicit service_role table privileges for the required operations; account for PostgREST schema cache and generated types. Wrap operations in one database function call, with transaction rollback on error. Define stable internal SQLSTATE or error codes, map only recognized errors to public API codes, and do not leak SQL internals.

**`borrow_book(p_book_id uuid, p_borrower_id uuid, p_due_date date default null)`**

1. Lock book row with `SELECT ... FOR UPDATE`; if missing return BOOK_NOT_FOUND; if archived, BOOK_ARCHIVED conflict.
2. Verify borrower exists; rely on FK for final integrity. Compute current business date in DB, default due date +14 and validate range 0–90 days.
3. Check active loan and insert one new row; partial unique index is the final race-condition guard. Map only the named uniqueness constraint to BOOK_ALREADY_BORROWED. Return created loan with identifiers and dates.
4. Concurrent requests for the same book must create exactly one active loan and one conflict, regardless of clients or instances. Different physical copies can be loaned independently.

**`return_book(p_loan_id uuid)`**

1. Resolve book ID from loan, then lock corresponding book row and loan row in that order (all circulation/destructive routines use book-first order). Re-read after locking. Missing loan -> LOAN_NOT_FOUND.
2. Atomically update `returned_at = now()` only if null; if already returned -> 409 LOAN_ALREADY_RETURNED (not a second mutation). Return updated loan. No client-controlled return timestamp. The copy becomes available if no new active loan exists and it is not archived.

**`delete_book(p_book_id uuid)`**

1. Lock book first. Missing/already archived -> 404 in public catalog.
2. Active loan exists -> 409 BOOK_HAS_ACTIVE_LOAN; do not delete or archive.
3. If no loan history, hard-delete row; otherwise set archived_at to now() to preserve FK/history. Return mode (`deleted`/`archived`) with ID. Archived book disappears from standard catalog/search, remains visible via history, and cannot be borrowed or edited. No restore in this scope.

**Catalog edit:** update only whitelisted fields with `archived_at IS NULL`, never edit immutable accession code. If concurrent delete/archive occurs, update must not revive the record. Prefer row locking via update predicate or locked RPC. All write operations use server-generated timestamps. No free-form PATCH into database fields.

### 3.6 Read models and search

Use SQL views or read RPCs (security invoker and explicit role grants) for catalog availability and joined loan listings, and a single aggregate query/RPC for dashboard counts. Do not pull all rows then filter/paginate in JavaScript. No N+1 lookups. For views on PostgreSQL supported versions use `security_invoker = true`; verify permissions to deny anonymous/authenticated direct access. Define one consistent business date calculation. Historical loans show linked book (including archived) and current borrower name; document that borrower/title edits update the label displayed in history, not immutable snapshots.

### 3.7 ERD (include in DATABASE.md)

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

Also supply DBML (`docs/database.dbml`) for dbdiagram.io; express partial unique index and checks as notes when DBML cannot represent them. SQL migrations remain authoritative. Show a worked borrow/return sequence diagram in ARCHITECTURE.md.

## 4. Functional requirements and acceptance criteria

Convert this section into a formal, readable English BRD for the teacher, retaining IDs and priorities. Each user story includes verifiable acceptance criteria; use Given/When/Then format. Record requirement-to-test traceability, project objectives, stakeholders, scope, assumptions, business rules, NFRs, and acceptance/sign-off fields (leave names unknown blank). Do not submit the technical master prompt as the BRD.

| ID / Priority | User story | Acceptance criteria |
|---|---|---|
| FR-01 / P0 | As a librarian, I want to add, edit and delete books so the catalog stays accurate. | Given valid title, author, year and unique accession code, when saved, a persistent copy appears; invalid/missing data is rejected; duplicate accession returns 409; editing updates allowed fields; deleting an unused copy removes it; deleting a copy with active loan fails; deleting a copy with returned history archives it and preserves history. |
| FR-02 / P0 | As a librarian, I want to search and filter books. | Given existing books, when searching title/author (case-insensitive) or exact year, results match; combined filters work; year and pagination are validated; empty results are explained; archived books are excluded. |
| FR-03 / P0 | As a librarian, I want to register and find borrowers. | Given valid name and unique member code, when registered, the borrower persists and is selectable; duplicates fail; search by name/code and edit allowed contact fields; invalid input is rejected; borrower detail shows own loans. |
| FR-04 / P0 | As a librarian, I want to lend an available copy to a borrower. | Given an available book and existing borrower, when lending, one active loan is created with borrower, date and due date; the book becomes borrowed; missing book/borrower fails; archived book fails; duplicate attempts fail; two concurrent requests create only one active loan; default and maximum due date rules apply. |
| FR-05 / P0 | As a librarian, I want to return a borrowed copy. | Given an active loan, when returned, its returned_at is recorded and the book becomes available; record remains in history; repeat return receives conflict and no timestamp change; overdue loans can be returned. |
| FR-06 / P0 | As a librarian, I want to see all currently borrowed copies and their borrowers. | Given active and returned loans, when viewing Active Loans, only active/overdue loans appear with copy code, title, borrower and dates; returned items disappear after refresh; filters and pagination show consistent results. |
| FR-07 / P1 | As a librarian, I want a dashboard and loan history. | Dashboard shows counts for nonarchived copies, available copies, active loans, overdue loans, and borrowers; overdue count is a subset of active loans; total copies = available + borrowed; history includes returned and archived book data; all counts reflect persisted state. |
| FR-08 / P1 | As an authorized librarian, I want secure access when hosted online. | Valid allowlisted account can sign in/out; invalid account or nonstaff session cannot access UI/data; unauthorized API requests return 401/403; direct anonymous/authenticated Data API access fails; session refresh works; no signup route or public staff credentials. |
| FR-09 / P1 | As a librarian, I want clear feedback and usable screens. | Every list has loading, empty, error states; forms show field-level errors; destructive actions require confirmation; actions show success/failure feedback; keyboard and mobile navigation work. |
| FR-10 / P2 | As a librarian, I want to export the active loan list if needed. | Only authorized operator can export matching rows; export is bounded and neutralizes CSV formula injection; no unnecessary PII; feature is not required for release. |

### Non-functional requirements

- NFR-01 Integrity: transactions, FKs, checks, partial unique index; no duplicate active loan under concurrency. No orphaned loans.
- NFR-02 Security: all private routes require verified staff session; no data exposure through direct Data API; no secret in logs, bundle or history; safe request origin checks and structured input validation; deny by default.
- NFR-03 Performance: pagination default 20/max 100, stable ordering; no N+1; query database instead of fetching all; avoid unbounded exports. On the documented local test environment, record actual sample latency for representative operations; do not promise an unmeasured SLA.
- NFR-04 Usability: responsive desktop/mobile UI; clear labels, focus indicators, accessible dialog, contrast and validation; no horizontal page overflow at 360px. Tables may scroll within their containers.
- NFR-05 Maintainability: strict TypeScript, meaningful names, separation of UI/business/data layers, no unnecessary dependencies, repeatable install and migration steps.
- NFR-06 Reliability: graceful expected and unexpected errors, no fake data fallback or optimistic loan success; tests for critical logic and migrations; no runtime reliance on persistent filesystem.
- NFR-07 Deployment: support Vercel Node.js runtime and Supabase Free without paid integrations; document free-tier limits and project pausing.
- NFR-08 Learning: all four students can explain the data flow, constraints, API, Git workflow and tests. Provide study guide and live-demo scenarios.

## 5. REST API contract

Base `/api/v1`; JSON camelCase on the wire, snake_case in DB, mapping in repository boundary. Public `GET /health` returns minimal liveness (`{"status":"ok"}`), no DB credentials/version/host and no false claim of DB readiness. All other app data endpoints require librarian session. Use OpenAPI 3.1 with exact paths, schemas, status codes, examples and cookie authentication. Serve or document a local-only Swagger UI if useful; do not install heavy tooling merely for documentation. No unauthenticated testing bypass.

| Method | Path | Behavior |
|---|---|---|
| GET | /api/v1/health | Liveness only, 200 |
| GET | /api/v1/books | Search `q` title/author, `year`, `availability=all/available/borrowed`, optional `category`, `page`, `pageSize`, whitelisted `sort`; 200 |
| POST | /api/v1/books | Create copy; 201 + Location header |
| GET | /api/v1/books/{id} | Nonarchived copy detail incl. availability; 200/404 |
| PATCH | /api/v1/books/{id} | Partial edit of allowed fields, at least one field; 200/404/409 |
| DELETE | /api/v1/books/{id} | Hard delete/soft archive as rules dictate; 200 with deletion mode or 404/409 |
| GET | /api/v1/books/{id}/loans | History of that book incl. archived copy when it exists; paginated; 200/404 |
| GET | /api/v1/borrowers | Name/code search and pagination; 200 |
| POST | /api/v1/borrowers | Register; 201 + Location |
| GET | /api/v1/borrowers/{id} | Detail; 200/404 |
| PATCH | /api/v1/borrowers/{id} | Edit allowed fields; 200/404 |
| GET | /api/v1/borrowers/{id}/loans | Borrower loan history; paginated; 200/404 |
| GET | /api/v1/loans | `status=active/overdue/returned/all` (active includes overdue), `q`, `page`, `pageSize`; default active; 200 |
| POST | /api/v1/loans | `{bookId, borrowerId, dueDate?}` -> create loan; 201/404/409/422 |
| POST | /api/v1/loans/{id}/return | Empty body or `{}`; return loan; 200/404/409 |
| GET | /api/v1/dashboard | Consistent aggregate metrics in a single DB snapshot; 200 |

Use Supabase Auth sign-in/out through Next.js server actions or dedicated same-origin handlers. If handlers are selected, document them in API contract and secure them separately; do not invent a second auth mechanism.

### Response examples

```json
{"data":{"id":"<uuid>","accessionCode":"LIB-0001","title":"Clean Code","author":"Robert C. Martin","publicationYear":2008,"availability":"available"}}
```

```json
{"data":[],"meta":{"page":1,"pageSize":20,"total":0,"totalPages":0}}
```

```json
{"error":{"code":"BOOK_ALREADY_BORROWED","message":"This copy already has an active loan.","requestId":"<request-id>"}}
```

| Status | Meaning |
|---|---|
| 400 | Invalid JSON or malformed query/path |
| 401 | No valid authenticated session |
| 403 | Authenticated but not allowlisted, or invalid request origin |
| 404 | Resource not found/archived where applicable |
| 409 | Duplicate accession/member code, active loan, returned loan, archive conflict |
| 415 | Unsupported media type when JSON body is required |
| 422 | Structurally parsed but invalid input / field validation / due date rule |
| 500 | Unexpected server failure; generic message and request ID |
| 503 | Known temporary upstream failure, if distinguishable |

Include `fieldErrors` in validation errors if useful. Do not echo secrets or raw DB errors. Use strict schemas rejecting unknown write fields; no mass assignment. Validate UUID, bounded search, year, dates, page/limit and string normalization. Include request IDs and concise server logs without sensitive payloads. Distinguish absence of record from database failure. Keep error mapping tested and consistent. Document status/body convention for every endpoint.

## 6. UI/UX specification

Build a credible librarian dashboard, not a generic landing page. Choose restrained navy/slate, white/neutral surfaces and a teal/indigo accent; clean typography, consistent spacing and responsive layouts. Use icons with meaningful labels, not decorative clutter. No external images or invented metrics. All numbers and lists come from the real API. Avoid template-heavy design and gratuitous animation.

- **Login:** brand mark, email/password fields, password visibility option, loading/error states; no signup, no public demo credentials. Unauthenticated visitors redirect to login once auth is enabled. Authenticated nonstaff gets a clear access-denied screen and sign-out option.
- **Dashboard:** navigation, metric cards (catalog copies, available, borrowed, overdue, borrowers), recent active loans, quick actions (Add Book, Lend Book). Overdue is a subset; do not visually imply it adds to total loans. Explain overdue status using business timezone.
- **Books:** searchable paginated table with accession code, title, author, year, status badge, actions. Filters for availability/year/category. Add/Edit dialogs or pages, delete confirmation; borrow from available book, show current loan for borrowed copy. Detail view with description and loan history. Support mobile layout and no-results reset.
- **Borrowers:** paginated searchable list, add/edit form and detail page with current/history loans. Display minimal contact fields; no unnecessary PII in dashboard.
- **Loans:** tabs Active (includes overdue), Overdue, Returned, All; columns title/copy, borrower, borrowed date, due date, returned date (where appropriate). Lend dialog with searchable available books/borrowers, due date default, clear validation; return confirmation. After successful mutation, invalidate relevant query caches and refresh related counts. Disable submit during mutation; on conflict, show message and refresh availability. Do not treat a client-side check as concurrency protection.
- **Shared:** responsive sidebar/topbar, meaningful empty states, skeletons or loading indicators, accessible toasts/error messages, keyboard/focus restoration, 404 page and error boundary. Use accessible controls and confirm destructive actions. Ensure local routes are not just placeholders. Include screenshots of working pages in demo docs only after actual rendering; omit secret-bearing screens.

## 7. Authentication, security and environment

### Access model

The teacher does not require login. Implement the core first against a local Supabase instance, but protect data endpoints from the start via server authorization (phase 1 auth foundation may be implemented before catalog). Never ship or expose an anonymous write API to the internet. Use the same secure behavior locally and in production; no hidden bypass. If credentials are missing, show a safe setup error, never allow anonymous writes.

- Provision staff via Supabase Dashboard later; locally use a repeatable `scripts/create-demo-user` command that reads credentials from environment/secure input, with explicit local-only safety checks. No public signup or default hard-coded passwords. Disable public sign-ups in hosted configuration and local config when supported. No email verification bypass for remote environment.
- Use Supabase Auth SSR cookie client with current official session refresh pattern (Next.js proxy/middleware as supported by chosen stable version). Validate user on server with `getUser()` or the official verified-claims method appropriate to SDK; do not authorize from unverified `getSession()` alone. Check exact UUID membership in `LIBRARIAN_USER_IDS`, validated comma-separated list. Fail closed when empty/malformed. API checks independently; route protection must not rely on UI layout/proxy alone. Prevent open redirects; only allow safe local return paths.
- Create a separate `server-only` data client with `SUPABASE_SECRET_KEY` (prefer supported secret key, allow local legacy service role only through explicitly documented local config); disable session persistence/auto-refresh and never attach user cookies to privileged client. Use server-only modules and environment validation. Keep RLS on every table, no broad policies; revoke anon/authenticated grants to tables/views and RPCs; service_role explicit least necessary grants. Test direct API denial. Privileged SDK can bypass RLS, so every repository invocation from a user request must be behind server auth and validation; server-only is not a replacement for auth.
- Cookie-authenticated mutation endpoints require same-origin protection: compare Origin to trusted configured app origins; reject mismatching or absent Origin for browser mutation requests, document authenticated Postman usage with explicit matching Origin. Reject cross-site requests and unsupported content type where appropriate. Server actions use built-in origin protection plus authorization. Use Secure cookies on HTTPS, appropriate SameSite, and SDK-supported SSR cookie configuration. Never log cookies. Use POST for sign-out and mutation methods, not GET. Add basic security headers compatible with the app; avoid unsafe blanket CSP settings. Do not implement an in-memory rate limiter that assumes persistent instances; document provider Auth rate limits and any remaining limitation.

### Environment template

```dotenv
# Public Supabase URL/key only if needed by SSR/browser SDK; no privileged key here
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
# Server-only. Local legacy service-role value can be mapped here if SDK supports it.
SUPABASE_SECRET_KEY=
# Comma-separated verified Auth user UUIDs, not borrower IDs
LIBRARIAN_USER_IDS=
# Explicit allowed origins (comma-separated); include local URL in local env only
APP_ALLOWED_ORIGINS=http://localhost:3000
```

Use local Supabase CLI status to obtain local values and explain how to create a staff user, get UUID, set allowlist and restart. For compatibility with local SDK versions, document whether local anon/service_role keys are used; keep secrets in ignored env files. Do not assume cloud account exists. Do not run builds requiring real production secrets at module-import time; lazy validate environment at runtime or supply safe non-secret CI test placeholders as appropriate. Ensure no placeholder can grant auth or lead to accidental remote access. `.gitignore` must ignore `.env*` except `.env.example`, node_modules, .next, reports, local DB dumps, Supabase temp files and credentials. Check staged diffs for secrets before every commit.

## 8. Test strategy and quality gates

Use real PostgreSQL in local Supabase Docker stack for database tests; no fake SQLite substitute for PostgreSQL constraints. If Docker/toolchain is unavailable, implement tests, run independent unit/type/build checks and clearly report database/E2E as blocked. Never mark skipped tests PASS. Do not run destructive tests on hosted database. Validate local test URL/host/ref; explicit safety guard for reset, seed and test commands. Use test data generated per run or dedicated isolated local DB; do not reset user's existing DB without authorization.

| Layer | Required evidence |
|---|---|
| Unit | Zod schemas (required fields, normalization, year, ISBN, UUIDs, date range, pagination), availability/overdue calculation, error mapper, auth allowlist/origin logic, services with mock repositories. Include boundary and failure cases. |
| Database (pgTAP + integration) | Fresh migrations, FK rejection, code uniqueness, immutable codes, year/due date rules, one active loan partial index, borrow/return/archive functions, archived history, no active deletion, repeat return, anon/authenticated direct access denied, service role access works. |
| Race condition (real database or HTTP) | Two genuinely parallel independent requests/connections for the same copy, assert exactly one success and one expected conflict and exactly one active row. Also concurrent borrow/delete and return/borrow where practical; assert invariant and legitimate outcome, not a specific arbitrary scheduling order. |
| API | Auth 401/403, invalid origin/body/IDs, CRUD/search and combined filters, pagination/order, borrowing unknown borrower/book, active duplicate, return conflict, dashboard correctness. Use legitimate local session and real local DB for integration. |
| E2E | Login, create/edit/search book, register borrower, borrow, active loans view, duplicate blocked, return, history, delete unused copy/archive historical copy, logout, unauthorized redirect; desktop and mobile smoke. Tests must be deterministic and clean up/isolate data. |
| Build/CI | `npm ci`, lint, typecheck, unit tests, build; database/integration/E2E in separate CI job using local Supabase where supported. Actual local commands and outputs documented. |

Supply package scripts with clear usage (`dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:watch`, `test:db`, `test:integration`, `test:e2e`, `check`, `docs:pdf` or equivalent). Pin lockfile and use `npm ci` in CI. Verify chosen Next.js ESLint command for installed version, do not rely on removed `next lint`. No arbitrary coverage claims; aim to cover all core business invariants, report actual coverage where measured. Use explicit `TZ`/business date fixtures; tests must not depend on machine timezone or current midnight. Use production build smoke test after development smoke. Ensure integration/E2E scripts fail clearly when required services absent.

## 9. Local Git workflow and student collaboration

### Local work now

Initialize `main` and use one branch per phase (below). First commit on `main` is bootstrap only; thereafter create `git switch -c <branch>`, make small cohesive commits for meaningful units, run checks, locally merge with `git merge --no-ff <branch>` after phase gate. Keep feature branches until owner review; no force push/rebase rewriting history, no remote. If existing repo uses different default branch, record and respect it unless safe explicit migration. If tests cannot run due to environment, commit only as accurately labeled incomplete work, log blocker and continue independent phases; never tag release as verified until gates pass.

Use Conventional Commits in English with a meaningful subject and detailed body (what, why, checks and limitations). Example (do not claim unrun tests):

```text
feat(loans): enforce atomic lending and return invariants

- Add transactional borrow and return RPCs with book row locking
- Reject concurrent duplicate loans using partial unique index
- Preserve returned loan history and expose stable error codes

Validation: <actual commands and results>
Limitations: <actual limitations or none observed>
```

Each phase may have multiple commits and a merge commit. Do not make a single giant commit, empty commits, fake work or commit secrets. Update log before merge; run `git status`, `git diff --check`, inspect staged files. Record actual Git log and clean/dirty status in final handoff.

### Real group collaboration (required later, cannot be simulated)

The instructor requires each of four real students to use their own GitHub account, contribute in branches, commit and open pull requests. Local branches made by Codex under one user do NOT satisfy this requirement. Plan actual independently owned improvements/reviews before submission. Do not manufacture contribution evidence or assign completed work as if written by teammates. Suggested meaningful distribution (adapt once names are supplied):

| Student | Genuine post-baseline task examples | Evidence |
|---|---|---|
| 1 | Backend/database correctness: improve concurrent operation tests, review SQL invariants, fix any found issues | Own feature branch, commits, PR, test explanation |
| 2 | Frontend accessibility/responsiveness, form feedback and UI usability improvements | Own feature branch, commits, PR, screenshots/test evidence |
| 3 | QA/business analysis: add negative E2E cases, refine requirements/test traceability, report and fix defects | Own feature branch, commits, PR, test evidence |
| 4 | DevOps/documentation: improve CI reliability, run deployment checklist and add verified demo/setup documentation | Own feature branch, commits, PR, run evidence |

Students can redistribute real work and all should review cross-module code, explain their changes and test the complete app. Avoid trivial changes just to satisfy contribution counts. Do not use shared accounts. Add `docs/TEAM_WORKFLOW.md` with future commands, PR template, review checklist and actual member evidence fields left blank until done. Include an explicit warning: the generated baseline is AI-assisted; disclose it truthfully and confirm teacher's expectations about baseline vs student-owned development. If time permits, use the baseline as scaffolding and let each member extend/refactor or own genuine portions rather than presenting all agent-written code as their own.

Future owner workflow (instructions only, never run now): create empty GitHub repository under personal account; add all collaborators; optionally enable branch rules if available on plan; then `git remote add origin <actual URL>`, `git push -u origin main`. Each student clones, creates own `feat/...` branch, works, tests, commits, pushes and opens PR, another student reviews, merge after checks. Use one shared repository for all components. Confirm Vercel Hobby's current Git ownership/commit author restrictions before deploying; use a personal repository/authorized owner deployment if applicable, no impersonation or identity changes to bypass restrictions. If private collaborative repo integration is not supported by free plan, document legitimate owner CLI deployment or approved plan change without altering contribution history. No paid plan without approval.

## 10. Phased implementation roadmap (execute in order)

Each phase ends in verified code, a readable phase log and one or more local commits. The listed commit subjects are examples; adjust to actual work. Keep branches meaningful. No optional extra until minimum functionality is working. Secure authorization is built before exposing any data endpoint; polished auth UI can follow core.

| Phase | Local branch | Deliverables and phase exit gate | Example commits |
|---|---|---|---|
| 0 — Discovery/bootstrap | main (initial) | Workspace/toolchain audit, git init, spec, `.gitignore`, minimal AGENTS/README, decisions/phase log, stable Next.js TypeScript setup, lockfile, basic lint/type/build | `chore: initialize LibraryHub repository`; `docs: establish implementation specification` |
| 1 — Database + security foundation | `feat/database-foundation` | Supabase local config, migrations, 3 tables, constraints/triggers, indexes, grants/RLS, loan RPCs, read models, generated types, fictional seed, verified session/allowlist and secure server clients, minimal login flow, local DB tests | `feat(db): create catalog and circulation schema`; `feat(db): enforce atomic loan operations`; `feat(auth): establish librarian authorization`; `test(db): cover core invariants` |
| 2 — Catalog vertical slice | `feat/book-catalog` | Catalog repository/service/schemas, API CRUD/search/delete, UI working basic forms/list, unit/integration tests; add/edit/delete/search works with persisted real local DB | `feat(books): implement catalog API`; `feat(ui): add catalog management`; `test(books): cover validation and deletion` |
| 3 — Borrower vertical slice | `feat/borrowers` | Borrower API/UI, searchable selectable borrowers, detail/history support (history may finalize in next phase); tests | `feat(borrowers): implement member management`; `test(borrowers): verify member validation` |
| 4 — Circulation/core release | `feat/circulation` | Borrow/return endpoints, active loan list with borrower, due date handling, UI actions, race tests, historical records, core demo path tested end-to-end. Gate all four instructor requirements before extras. | `feat(loans): implement borrowing and returns`; `feat(ui): add active loans workflow`; `test(loans): verify concurrency and history` |
| 5 — Dashboard and UX | `feat/dashboard-ux` | Dashboard metrics, recent loans, polished auth/navigation, history and filters, mobile/accessibility/loading/error states; optional CSV only if all gates green | `feat(dashboard): add circulation metrics`; `feat(ui): polish responsive librarian workspace` |
| 6 — Hardening and QA | `test/release-hardening` | Complete unit/API/DB/race/E2E tests, security/permission audit, production build and smoke test, fix defects, dependency audit and actual report | `test: add full-stack regression coverage`; `fix: address verified security and usability issues` |
| 7 — Documentation and CI | `docs/course-delivery` | BRD PDF, API/OpenAPI, ERD/DBML, architecture, AI usage report, team workflow, study/demo guide, GitHub Actions, deployment runbook, validate docs and PDF; ensure every requirement mapped | `ci: add reproducible quality checks`; `docs: deliver course requirements and handoff` |
| 8 — Local release | `chore/local-release` | Clean-install verification, local migration/seed verification, all applicable checks, final test report, log and status, honest remaining blockers. Tag `v1.0.0-local` only when all required local gates passed; otherwise no release tag and explicit incomplete status. | `chore: prepare verified local release` |

If the environment blocks Docker or browser installation, do not skip implementing DB/E2E tests and do not substitute mock tests as full integration evidence. Track blocked gates and provide exact owner commands. If core gates are not green, don't label optional UX as priority over fixing core; independent docs can still be completed.

## 11. Course submission, documentation and PDF

Create real documents reflecting the actual code, not aspirational boilerplate.

- `README.md`: features, screenshots if real, stack, architecture overview, setup prerequisites, environment, `npm ci`, local Supabase startup, seed/demo user, run/test commands, known limitations, Git workflow, deployment status. Make Windows PowerShell and Unix usage clear; avoid assuming Bash only. Do not put actual secrets in examples.
- `docs/BRD.md` and `docs/BRD.pdf`: English teacher-ready requirements document with title page (IT 371, LibraryHub, four blank name fields until supplied), overview, objectives, stakeholders, scope, FR/NFR, user stories/acceptance criteria, business rules, traceability, assumptions, out-of-scope, signoff. Keep document concise but complete. Use a reproducible local Markdown-to-HTML/PDF pipeline or Playwright/Chromium PDF export; include print styling and embedded fonts available locally, A4 page layout, page numbering if supported, good pagination, readable tables, no clipped text, no secrets. Generate the real PDF and inspect rendered pages/extracted text. If browser/export unavailable, preserve source and script, state PDF not generated; do not rename Markdown to PDF.
- `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/database.dbml`: component and sequence diagrams, ERD, constraints, transaction walkthrough, query strategy, design tradeoffs, serverless deployment and auth boundaries.
- `docs/openapi.yaml` + `docs/API.md`: actual validated OpenAPI contract, example calls and authentication/testing instructions, error semantics. Validate spec with appropriate tooling.
- `docs/TEST_REPORT.md`: actual date/tool versions, commands, pass/fail/skip counts, environment limitations, race result and unresolved defects. No invented results.
- `docs/AI_USAGE_REPORT.md`: truthful report of AI-assisted spec creation (this master prompt), actual agent steps, prompts or summaries actually used, review/test process, AI limitations/errors, human verification still required, what students must understand. Explicitly distinguish agent-generated changes from student work. Include examples from real implementation only. No invented human reviews, PRs or percentages. Leave fields for students to add their actual work later.
- `docs/TEAM_WORKFLOW.md`: one repo plan, four accounts, branch/commit/PR requirements, meaningful contribution ideas, review criteria and links placeholders; actual evidence not yet present. `.github/pull_request_template.md` includes description, requirement IDs, testing, screenshots if applicable, AI involvement, security and reviewer checklist.
- `docs/DEPLOYMENT.md`: runbook below, provider free-tier notes, migration/rollback and environment handling; no claim of actual cloud deployment.
- `docs/DEMO_GUIDE.md`: 5–8 minute demo path demonstrating all four instructor requirements, race test evidence, DB schema, Git history, extras and failure cases. Fictional inputs. Include setup fallback (local run if cloud down), presentation checklist and questions.
- `docs/STUDY_GUIDE.md`: each member must understand flow Browser → API → Auth/Service → Repository → PostgreSQL; why SQL partial unique index matters; locking vs application check; soft vs hard delete; HTTP statuses, TypeScript/Zod, RLS and privileged client, Next.js/Vercel serverless, tests, CI, Git branch/PR/merge. Add at least 15 realistic oral questions with concise answers tied to real code paths. Explain each feature enough for a peer to read source.

## 12. Future deployment runbook (prepare now; do not execute remotely)

Check official provider docs on actual deployment day. Free allowances, runtime versions, key names and Git restrictions can change. No account creation or cloud deployment until owner explicitly requests it. Steps must be copyable and ordered:

1. Owner creates empty shared GitHub repository, invites other three students. Push local history using the real remote. Team completes actual PR collaboration before submission. CI should run on PRs and main; do not expose production secrets to PR workflows. Use local Supabase in CI for database tests, not cloud DB. If CI job unavailable on plan, document local verification and limitation.
2. Owner creates Supabase Free project in suitable nearby available region (record actual region, no invented credentials). Store DB password in password manager. Install/login CLI if needed. Link using explicit project ref; verify target project before `supabase db push` (review pending migrations/dry run where supported). Never use remote `db reset`; never run local-only seed scripts remotely accidentally. Verify tables, indexes, functions, grants/RLS in cloud. Use versioned migrations, not uncontrolled SQL editor drift. For changes after release, prefer forward-fix migrations; document backup/export and rollback limitations of Free plan.
3. Disable public signups in Supabase Auth. Create staff account(s) via dashboard, verify allowed UUIDs, keep passwords private and share demo access with instructor via appropriate private channel only if required. Set Supabase site URL/allowed redirect URLs accurately for deployed domain; no wildcard redirects without necessity. Use fictional records only.
4. Owner creates Vercel Hobby project importing the single repository or uses owner-authorized CLI deploy if Git integration restrictions prevent it. Framework preset Next.js, repo root, npm install/build defaults, supported pinned Node major. Verify current Hobby personal noncommercial use terms and Git collaboration limitations. Keep app within free quotas, no billing changes. No separate API deployment. Configure production and preview env separately; use separate local/test DB for PR tests, don't let untrusted preview code access production secrets. Never add privileged env vars to `NEXT_PUBLIC_...`. Set `APP_ALLOWED_ORIGINS` to exact trusted deployed origin(s) after domain assigned and redeploy when changed. Do not guess provider-assigned URL.
5. Verify HTTPS, sign-in and sign-out, unauthorized requests, data API direct access denial, core CRUD/lend/return and dashboard with fictional data, cloud logs and no secrets. Do not run destructive DB tests remotely. Confirm app/API work after refresh and on another device. Capture actual deployment URL, Git commit, migration version and dated verification results. Until verified label as deployment-ready only.
6. Supabase Free project may pause after low activity; check/resume before presentation, test Vercel deployment and database connectivity, retain a local demo fallback. Do not schedule artificial traffic just to circumvent free-plan pausing. Document backup and service limits; check official current terms.

### Official references to verify

- https://nextjs.org/docs/app/getting-started/route-handlers
- https://nextjs.org/docs/app/getting-started/installation
- https://vercel.com/docs/frameworks/full-stack/nextjs
- https://vercel.com/docs/plans/hobby
- https://vercel.com/docs/git
- https://supabase.com/docs/guides/local-development
- https://supabase.com/docs/guides/deployment/database-migrations
- https://supabase.com/docs/guides/database/secure-data
- https://supabase.com/docs/guides/database/postgres/row-level-security
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/auth/server-side/nextjs
- https://supabase.com/docs/guides/platform/free-project-pausing

## 13. Final release checklist and response format

Before reporting completion, verify:

- [ ] All four instructor product requirements work against actual local PostgreSQL, through UI and API.
- [ ] Double borrowing blocked by DB, concurrent test executed and verified.
- [ ] Active loan list includes borrower; returned/history and deletion rules work.
- [ ] Login, session, server authorization, direct Data API permissions and origin guard verified.
- [ ] No secrets or personal data in repository or output; git status reviewed.
- [ ] Clean install, lint, typecheck, tests, production build and smoke run verified; skipped items listed separately.
- [ ] README/setup commands tested or explicitly marked not executed.
- [ ] BRD PDF generated and visually inspected; editable source and requirement traceability present.
- [ ] ERD/DBML, OpenAPI, QA report, AI report, team workflow, study guide, deployment instructions present.
- [ ] Meaningful local commits, phase branches and merge history exist under real Git identity; no remote/push/deploy done.
- [ ] No claim of completed group PR requirement or live deployment until those actually happen.

Final response to the owner in Azerbaijani, concise but concrete:

1. Repository absolute path and local branch/tag status.
2. Implemented features and actual requirement status.
3. Local startup commands, database/auth bootstrap and safe test steps.
4. Test table with actual results and exact blockers; production build status.
5. Local Git history summary (`git log --oneline --graph --all` excerpts) and clean/dirty status.
6. File paths to BRD PDF, AI report, API spec, database design, deployment runbook and study guide.
7. Remaining owner actions: create GitHub repo, real group collaboration/PRs, Supabase project and Vercel deployment. List any missing tool/credential without exposing secrets.
8. Known limitations/decisions and whether local release is fully verified or partial.

Start execution now. Deliver the actual repository locally, not only a proposal. Keep working through independently executable phases. Stop before any remote mutation.
