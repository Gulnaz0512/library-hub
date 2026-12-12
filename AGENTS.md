# LibraryHub

One strict TypeScript Next.js app. PostgreSQL migrations in supabase/migrations define the data contract. Routes authenticate librarians before calling feature services and server-only repositories.

Use Node 24 and npm. Run npm ci, npm run lint, npm run typecheck, npm test, and npm run build. Follow README.md for local database, integration, and browser tests.

One book row is one physical copy. A partial unique index and book-first row locks protect borrowing, returns, and deletion. Asia/Baku defines the business date. Never expose service credentials or add an anonymous data path.

Use English in code, docs, and commits. Commit locally by phase and obtain explicit authorization before remote writes.
