# Future deployment runbook

This guide begins after the owner authorizes cloud activity. Record the verified domain, migration version, Git commit and time after successful live testing. No cloud state is created by the local setup.

1. Create an empty shared GitHub repository. Invite three collaborators. With the intended remote explicitly verified, run `git remote add origin <actual-url>` and `git push -u origin main`. Implement the genuine PR workflow in [TEAM_WORKFLOW.md](TEAM_WORKFLOW.md). Protect CI secrets from untrusted pull requests.
2. Create a Supabase Free project in a supported region. Store its DB password privately. Set `SUPABASE_PROJECT_REF` in the shell to the intended project reference, then run `npx supabase login`, `npx supabase link --project-ref <actual-ref>`, and review `npx supabase db push --dry-run`. With the target and migrations verified, run `npx supabase db push`. Inspect tables, constraints, functions, RLS and grants. Run any fixture entry manually with fictional content only. Never use a remote reset or give remote credentials to local destructive test commands.
3. Disable public sign-ups in Supabase Auth, create authorized staff in the dashboard, and record only their Auth UUIDs for the allowlist. Configure exact Site URL and any required redirect URLs. Supply passwords through a private channel. Check Supabase Auth’s configured rate limits before public access.
4. Verify the current Vercel Hobby terms and Git repository collaboration limits. Create one Next.js project using the root, Node 24 and `npm ci`. If Git integration does not support the course repository, the owner may separately authorize a CLI deployment from a reviewed commit. Record the legitimate deployment method without changing teammate identities.
5. In Vercel, set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `LIBRARIAN_USER_IDS`, and `APP_ALLOWED_ORIGINS`. Use the exact HTTPS app origin. Keep Preview isolated from Production credentials. Redeploy after changing allowed origins. Use Supabase’s publishable and secret keys for hosted configuration.
6. Use HTTPS and check liveness, login, reload, logout, unauthorized requests, direct Data API denial, catalog writes, borrowing, history, and dashboard against fictional records. Confirm logs contain request IDs without secrets. Document the date, URL and revision. Do not run destructive local test commands against the hosted project.
7. Verify remaining free usage quotas and project availability before presenting. Supabase Free projects can pause owing to low activity. Resume if needed using the dashboard and keep a local demonstration available. Use planned PostgreSQL exports before significant changes. Prefer new forward-fix migrations. Restoring or reverting data requires a reviewed, separate procedure.

Verify current plan constraints on deployment day.

- [Supabase pricing](https://supabase.com/pricing)
- [Supabase deployment and migrations](https://supabase.com/docs/guides/deployment/database-migrations)
- [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
- [Vercel Hobby](https://vercel.com/docs/plans/hobby)
- [Vercel Git integration](https://vercel.com/docs/git)
