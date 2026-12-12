# Test report

**Observed on 12 December 2026 in Asia/Baku.** Windows, Node 24.15.0, npm 11.12.1, Next.js 16.4.5, Vitest 5.1.2, PostgreSQL 16.8, and Playwright 1.65.2 with the installed Microsoft Edge Chromium executable. Native PostgreSQL used a workspace-owned temporary cluster and fictional records.

| Check | Command or scope | Result |
|---|---|---|
| Clean install | `npm ci --offline --cache "%LOCALAPPDATA%\npm-cache" --no-audit --no-fund` using the PowerShell equivalent | Passed. 528 packages installed. |
| Lint and TypeScript | `npm run lint`, `npm run typecheck` | Passed after correcting configuration, route types and SDK response nullability. |
| Unit suite | `npm test` | 14 passed, 0 failed. |
| Production bundle | `npm run build` | Passed. Private routes were generated as dynamic route handlers and pages. |
| Development and production smoke | `npm start` on 127.0.0.1:3100 and `npm run dev` on the same isolated origin, with `npm run smoke -- --browser` | Liveness 200, anonymous API 401, foreign origin 403, private-page redirect, password toggle and 360px sign-in layout passed. No staff account or live Supabase data was used for this smoke check. |
| Native migration and seed | `psql` against PostgreSQL 16.8 with the three application roles | Passed. Five seeded copies, two active loans, one overdue loan, three borrowers. |
| Native SQL assertions | `psql -X -f tests/integration/database-assertions.sql` in the isolated cluster | Passed. Verified immutable identifiers, literal search, year and due-date rules, foreign key, partial uniqueness, deletion, return, dashboard and direct role privilege checks. |
| Native PostgreSQL concurrency | `npm run test:race` equivalent with a loopback native database | 1 test passed covering 3 different race scenarios. For two simultaneous borrows, exactly one request succeeded, one returned `BOOK_ALREADY_BORROWED`, and one active loan persisted. |
| OpenAPI | `npm run docs:check` | Passed YAML parsing, local references and exported methods for 12 paths. |
| BRD PDF | `npm run docs:pdf` with installed Chromium, Windows PDF renderer | Passed. Five rendered A4 pages visually reviewed. |
| Supabase local Docker, pgTAP and generated types | `npx supabase start`, `npm run test:db`, CLI schema export | Blocked. Docker named-pipe access denied and the CLI could not write its local telemetry file. PostgreSQL-native test results above cover SQL independently. |
| Authenticated API and circulation E2E | `npm run test:integration`, `npm run test:e2e` | Pending an accessible Supabase local stack. The browser scenario is discoverable with `npx playwright test --list`. In particular, session refresh, direct PostgREST denial and end-to-end staff workflows remain unverified. |
| Dependency audit | `npm audit --omit=dev --fetch-retries=0` | Registry advisory endpoint request failed in the restricted environment. |
| Git history | `git status --short --branch`, `git add`, `git log --oneline --graph --all` | Main is initialized and has zero commits. Staging returned permission denied for `.git/index.lock`. Untracked delivery files are present. |

Sample SQL latency against the seeded native database, 25 warm loopback queries per operation. The sample includes driver latency and excludes HTTP, authentication and hosted network time.

| Query | Median | p95 |
|---|---:|---:|
| Catalog title search with ordering and limit | 1.61 ms | 2.33 ms |
| Active loan list with ordering and limit | 2.33 ms | 3.05 ms |
| Dashboard counts | 1.04 ms | 1.62 ms |

The workspace delivered a built baseline with partial verification. Completion of the local release requires the full Supabase-backed gates and Git phase history. Team collaboration, GitHub Actions execution and hosted acceptance remain separate evidence.

## Local demo follow-up

The Docker control endpoint stopped responding while another project remained active on the standard Supabase ports. LibraryHub ran separately on Windows with PostgreSQL 16.8, Supabase Auth 2.199.0, and PostgREST 16.8 on loopback. The demo used a separate ignored fixture file and contained 29 copies, 12 borrowers, 8 active loans including 3 overdue loans, and 4 returned loans.

- `npm ci` passed after repairing incomplete optional lockfile entries.
- Lint, strict TypeScript, 14 unit tests, and the real database concurrency test passed.
- `npm run test:integration` passed against real Auth and PostgREST. It covered session refresh, staff authorization, direct Data API denial, and circulation.
- `npm run test:e2e -- --timeout 90000` passed in Chromium after making lending form labels explicit and using a case-insensitive status selector. The workflow covered desktop circulation, duplicate borrowing, catalog deletion and archive, mobile navigation, and sign-out.
- The demo librarian dashboard was opened in the browser. The local process health check returned HTTP 200.

Docker-managed pgTAP and the Supabase CLI schema-type export were unverified at that stage. The runtime files, credentials, and extra demo fixture are ignored by Git.

## Pre-deployment Auth CI fix · 13 December 2026

Reproduced the failed GitHub Actions assertion locally on Next.js 16.4.5 in production mode against an isolated Supabase CLI 3.5.0 Docker stack. With the original config, the Auth service disabled the email provider. Two confirmed test users both received HTTP 422 with `email_provider_disabled` directly from the SDK. The Next.js nonstaff sign-in returned `/login?notice=credentials` instead of the expected `/login?notice=denied`. With the fixed config, both accounts authenticated and public signup remained disabled.

| Check | Observed result |
|---|---|
| `npm run check` | Lint, strict TypeScript, 14 unit tests, and production build passed. |
| `npm run docs:check` | OpenAPI validation passed for 12 paths. |
| `npm run test:db` | 16 pgTAP checks passed. Used `--workdir` to target the isolated local stack. |
| `npm run test:race` | 1 test passed across three concurrency scenarios. |
| `npm run test:integration` | 1 suite test passed against `next start`, covering invalid credentials, nonstaff denial, librarian access, closed signup, session refresh, and circulation. |
| `npm run test:e2e` | 1 Chromium test passed against `next start`, covering circulation and mobile navigation. |
| Supabase migration CLI | Confirmed version 3.5.0 help lists `--remote=<ref|branch|url>`, `--dry-run`, and `--skip-vault`. |

The hosted Supabase migration, Vercel deployment, and hosted smoke test are still pending. The Supabase CLI schema-type export remains unverified.
