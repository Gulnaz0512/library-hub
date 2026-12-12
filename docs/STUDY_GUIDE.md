# Study guide

Follow a lending click from the loan form to the Next.js route handler, the authorization and date checks, the Supabase repository and the SQL function. Read the test and reproduce it on an isolated local database.

| Oral question | Suggested answer and source |
|---|---|
| 1. What does one books row represent? | One physical copy. The unique accession code identifies it. See the first table in the migration. |
| 2. Do two copies share an ISBN? | Yes. The catalogue validates ISBN shape and checksum per supplied value, with no unique ISBN constraint. |
| 3. What happens after a librarian clicks Lend? | `features/loans/components.tsx` posts to the route and the repository invokes `borrow_book`. Query invalidation refreshes availability. |
| 4. Why is the unique index partial? | It covers loans with no return timestamp. A copy can have one open loan and multiple returned loans. |
| 5. Why lock the book before the loan? | Competing borrow, return and deletion routines serialize on the same copy in a consistent order. |
| 6. Can overdue loans be reborrowed? | The existing loan stays open until return. Overdue is a display state derived from due date. |
| 7. Why use both locks and a unique index? | The lock coordinates business checks and mutations. The index protects the final invariant for every insert. |
| 8. How does Baku time affect a due date? | A date is valid during the entire business day. The SQL computes its boundary using Asia/Baku. |
| 9. How is an archive different from physical removal? | An archive keeps the book row for an existing loan foreign key and hides it in the catalog view. |
| 10. What happens on a repeat return? | `return_book` rejects it with `LOAN_ALREADY_RETURNED`. The API maps this to 409. |
| 11. When does a route respond 401 or 403? | 401 means identity verification found no valid session. 403 means the user or origin is unauthorized. |
| 12. Why use both TypeScript and Zod? | TypeScript checks source contracts. Zod validates runtime data from the network. |
| 13. Where do API validation errors come from? | `src/lib/api/handler.ts` returns 400 for invalid parameters or JSON and 422 for invalid write fields. |
| 14. What prevents direct access from a staff session? | Staff authorization is checked by Next. PostgreSQL grants deny ordinary Auth identities, even staff. |
| 15. What does RLS do for the service client? | The privileged role bypasses RLS. Its key stays server-side and its calls require application authorization and database grants. |
| 16. How does pagination stay deterministic? | SQL sort columns are allowlisted and the result uses an ID tie-breaker with bounded pages. |
| 17. Why put the API in the same Next.js project? | Browser and API share an origin and deployment. Route Handlers are stateless Node handlers. |
| 18. What does the race test prove? | Independent PostgreSQL connections attempt conflicting operations. The test checks persisted active rows and permitted outcomes. |
| 19. How does Git prove individual contribution? | Each student uses their own account and submits attributable commits and reviewed PRs. See the team workflow. |
| 20. Does a passing unit suite prove deployment? | Each environment has separate evidence. Build, real Auth/Data API, browser tests and hosted smoke must be recorded independently. |
