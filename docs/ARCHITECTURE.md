# Architecture

LibraryHub is one Next.js App Router application. The browser uses same-origin JSON. Next.js Route Handlers validate verified librarian identity, check mutation origins, parse inputs and call feature services. Server-only repositories use a separate Supabase SDK client to access PostgreSQL. The application needs no persistent runtime filesystem.

```mermaid
flowchart LR
    B[Browser and TanStack Query] --> R[Next.js Route Handlers]
    R --> A[Verified Supabase Auth session and staff allowlist]
    R --> S[Feature services and Zod schemas]
    S --> D[Server-only repositories and privileged SDK]
    D --> P[Supabase PostgreSQL]
    A --> U[Supabase Auth]
```

Protected page layouts handle navigation. Every data handler runs its own authorization guard. The browser never receives the database key. Short-lived Next.js requests send the authorization and data queries over HTTPS on deployment. Private responses use explicit no-store semantics. An HttpOnly, SameSite=Lax cookie adapter binds Supabase Auth SDK session storage to each request. The proxy can persist refreshed page cookies. API handlers can persist their own refreshed cookies and verify identity independently.

```mermaid
sequenceDiagram
    actor L as Librarian
    participant A as Circulation API
    participant S as Auth and service
    participant P as PostgreSQL
    L->>A: POST /api/v1/loans
    A->>S: Check origin, identity, allowlist and input
    S->>P: borrow_book(book, borrower, dueDate)
    P->>P: Lock copy, check availability, insert loan
    P-->>A: Created loan or known conflict
    A-->>L: 201 or 409 with request ID
    L->>A: POST /api/v1/loans/{id}/return
    A->>S: Check origin and identity
    S->>P: return_book(loan)
    P->>P: Lock copy then loan, record return once
    P-->>A: Updated loan
    A-->>L: 200
```

The service layer checks cross-field and business-date inputs. SQL owns the locking, state transitions and durable integrity. Supabase RLS and privilege revocation secure direct access. Since the database client bypasses RLS, trusting privileged headers or moving authorization into UI route protection would break the boundary.

The UI shares query state through a workspace provider. Successful and failed mutations refresh relevant active queries through cache invalidation. SQL read models deliver joined summaries without per-row network calls. Passwords and session cookies are outside logs. The standard API error includes a random request ID that can be supplied to maintainers.
