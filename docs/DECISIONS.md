# Implementation decisions

- Use the existing workspace root. Preserve the supplied prompt at its original path and in `docs/MASTER_SPEC.md`.
- Use Node 24 LTS, Next.js App Router and Supabase. The npm lockfile pins stable versions available in the local npm cache because direct registry requests returned EACCES. Registry HTTP downloads and audit were unavailable in the workspace.
- Use a single library and librarian role with a server-verified UUID allowlist. The source cache included `@supabase/supabase-js` and lacked `@supabase/ssr`. A small request-scoped cookie storage adapter uses the official Auth SDK for server verification and refresh. The full Supabase session-flow suite still needs an accessible local stack.
- Use immutable accession and member codes from creation. Historical loans display the current title and borrower name. Missing optional contact details and metadata are stored as SQL null. ISBN and contact format checks are API responsibilities beyond the shape constraints defined by SQL.
- Apply DDL to isolated native PostgreSQL 16 for schema and race verification when Docker is unavailable. The Supabase CLI export of schema types remains pending. Checked-in TypeScript database types reflect the migration.
- Defer the optional CSV export and theme switch. Release tagging requires the full local verification gate.
