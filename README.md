# LibraryHub

A local-first IT 371 library workspace for cataloging physical copies, managing borrower records, lending and returning books, and reviewing circulation. The app uses Next.js and strict TypeScript with Supabase Auth and PostgreSQL. See the [test report](docs/TEST_REPORT.md) for the current verification status.

## Run locally

1. Install Node.js 24, npm and Docker Desktop or a compatible local Docker engine. Use this workspace as the project root.
2. Run `npm ci`, then `npx supabase start`. On an empty local stack, start applies the migration and loads fictional seed data. Use `npx supabase status -o env` locally to obtain keys without publishing the output. The official Supabase guide covers platform prerequisites. [Local development guide](https://supabase.com/docs/guides/local-development)
3. Copy `.env.example` to `.env.local` using `Copy-Item .env.example .env.local` in PowerShell or `cp .env.example .env.local` on Unix. Set the local Supabase URL shown by the CLI, `http://127.0.0.1:55321` with this project's configuration, and the publishable and secret keys. If the CLI exposes only legacy local keys, put the anon key in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and service-role key in `SUPABASE_SECRET_KEY`. Add a local, fictional `LIBRARYHUB_DEMO_EMAIL` and a private `LIBRARYHUB_DEMO_PASSWORD` of at least 12 characters.
4. Run `npm run demo:user`. Copy the printed Auth user UUID into `LIBRARIAN_USER_IDS`. Keep `APP_ALLOWED_ORIGINS=http://localhost:3000` and use this same hostname in the browser. For another allowed local hostname, add the exact origin explicitly.
5. Run `npm run dev` and open [LibraryHub locally](http://localhost:3000). For the build, run `npm run build` then `npm start`. Restart after environment edits.

The bootstrap script permits only the local Supabase API port. It can return a preexisting user UUID when the supplied credentials verify. Keep passwords and all local key values in your ignored environment file. Do not reset a database with existing work. For local teardown, confirm that this is the `libraryhub-local` stack and that any local data you wish to retain is backed up before stopping it.

Keep extra manual demo fixtures in `supabase/seed.local.sql`. That file is ignored by Git. Apply it only to the local LibraryHub database on port `55322` after the base migration and seed run.

## Verification

| Command | Purpose |
|---|---|
| `npm run check` | Lint, typecheck, unit tests and production build |
| `npm run smoke -- --browser` | Liveness, anonymous authorization and sign-in screen |
| `npm run test:db` | Run pgTAP on the current local Supabase stack |
| `npm run test:race` | Test three competing operation pairs against isolated PostgreSQL |
| `npm run test:integration` | Auth, API, direct Data API grants and circulation |
| `npm run test:e2e` | Browser workflow and mobile layout |
| `npm run docs:check` | Validate OpenAPI YAML references and coverage of route methods |
| `npm run docs:pdf` | Regenerate the BRD PDF from Markdown |

For race, integration and browser tests, use an isolated local stack started from this repository. Set `LIBRARYHUB_LOCAL_DB_TEST=1`, `LIBRARYHUB_TEST_DB_URL` to the local PostgreSQL connection string reported by the CLI, and `LIBRARYHUB_TEST_APP_URL=http://localhost:3000` in `.env.local`. For the nonstaff test set `LIBRARYHUB_NONSTAFF_EMAIL` and `LIBRARYHUB_NONSTAFF_PASSWORD`, then run `npm run demo:user -- --nonstaff`. Keep its UUID outside the allowlist. Run `npx playwright install chromium` for browser tests and PDF export. Set `LIBRARYHUB_BROWSER_EXECUTABLE` to a compatible installed Chromium executable when using one. For full-stack test stability, serve the production build on the configured local origin.

Native PostgreSQL checks are also possible with the local Supabase roles initialized and the migration applied to an isolated PostgreSQL 16 database. The database fixture and race tests are in `tests/integration`. The Data API and browser suites require the full Supabase stack.

Regenerate the provider schema snapshot after schema edits with `npx supabase gen types typescript --local`. In PowerShell, avoid default UTF-16 redirection in versions that emit it. The checked-in application-facing schema types live in `src/lib/database.types.ts`. See [database documentation](docs/DATABASE.md) for privilege and migration details.

## Course delivery

- [Business Requirements PDF](docs/BRD.pdf) and [editable BRD](docs/BRD.md)
- [API guide](docs/API.md) and [OpenAPI](docs/openapi.yaml)
- [Architecture](docs/ARCHITECTURE.md), [database and ERD](docs/DATABASE.md), and [DBML](docs/database.dbml)
- [AI usage](docs/AI_USAGE_REPORT.md), [team workflow](docs/TEAM_WORKFLOW.md), [study guide](docs/STUDY_GUIDE.md) and [demo guide](docs/DEMO_GUIDE.md)
- [Deployment runbook](docs/DEPLOYMENT.md)
- [Decisions](docs/DECISIONS.md), [implementation log](docs/IMPLEMENTATION_LOG.md) and [test report](docs/TEST_REPORT.md)

The GitHub collaboration and cloud deployment milestones require follow-up by the project owner.
