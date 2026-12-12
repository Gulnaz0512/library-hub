# LibraryHub

## Business Requirements Document

**IT 371 · Library Book Manager**

**Submission team**

1. Name ______________________________________
2. Name ______________________________________
3. Name ______________________________________
4. Name ______________________________________

**Instructor:** ______________________________________

**Document purpose**

Define the business behavior and acceptance criteria for a course demonstration of physical-copy catalog management and library circulation.

<!-- page -->

## 1. Business context and scope

A librarian needs a reliable view of the library’s physical copies, the people borrowing them, and the status of their loans. The project replaces manual tracking with a searchable catalog and persisted circulation history.

### Objectives and stakeholders

- The librarian can maintain the catalog, register borrowers, lend a copy and record its return.
- The librarian can identify every borrowed copy, its current borrower, and the due date.
- The instructor can assess the application, database constraints, and team delivery against the acceptance criteria.
- Four students maintain one shared repository and produce genuine, individually attributable contributions and reviews. The instructor and students sign off after evaluating the deliverables.

### Business rules

| Rule | Requirement |
|---|---|
| BR-01 Physical inventory | One record represents one physical copy. Copies can share a title and ISBN and have distinct immutable accession codes. |
| BR-02 Borrowers | A borrower has an immutable member code and a name. Email and phone are optional. Borrowers have no application account. |
| BR-03 Circulation | A copy has at most one open loan. Overdue loans remain open. A return records the actual time and preserves history. |
| BR-04 Business time | Asia/Baku defines the calendar date. Due dates range from today through day 90, inclusive, and default to day 14. Overdue starts the day after the due date. |
| BR-05 Catalog deletion | An unused copy is deleted. A returned copy with history is archived. A borrowed copy cannot be deleted until returned. |
| BR-06 Staff access | Verified, allowlisted staff can access the workspace. Staff create borrower records. |

### Scope and assumptions

One library operates the system. All published demonstrations use fictional borrowers and copies. Categories are optional text. Book publication years start at 1 and may extend to the current business year plus one. Staff accounts are provisioned by an authorized administrator.

Reservations, fines, notifications, payments, borrower self-service, external book lookups, and inventory procurement are outside project scope. FR-10 is optional for a later iteration.

<!-- page -->

## 2. Functional requirements and acceptance

| ID / Priority | Librarian user story | Given / When / Then acceptance criteria |
|---|---|---|
| FR-01 / P0 | I want to maintain the catalog so it reflects physical holdings. | Given valid fields and a new accession code, when I save, then the copy persists. Given invalid fields or a duplicate code, when I save, then the request is rejected. Given an existing copy, when I edit allowed fields, then they change. Given an unused, borrowed, or returned copy, when I delete it, then it is respectively removed, refused, or archived with history. |
| FR-02 / P0 | I want to search the catalog so I can locate a copy. | Given matching books, when I search by case-insensitive title/author or exact year, then matching nonarchived copies are returned. Given combined filters or a page request, when I search, then valid filters combine and order is deterministic. Given invalid values or no matches, when I search, then I receive validation or an empty state. |
| FR-03 / P0 | I want to register borrowers so I can select them for loans. | Given a valid name and unique code, when I save, then the borrower is searchable by name/code and available for lending. Given invalid data or a duplicate code, when I save, then the request is rejected. Given a borrower, when I edit contacts or open the record, then I can save permitted changes and see that borrower’s loans. |
| FR-04 / P0 | I want to lend an available copy so a borrower can take it. | Given a valid available copy and borrower, when I lend, then the copy becomes borrowed and one loan records a valid due date. Given missing IDs, an archived copy, or an invalid due date, when I lend, then the request fails. Given two simultaneous requests for one copy, when both complete, then one succeeds and one conflicts. |
| FR-05 / P0 | I want to return a copy so it can be lent again. | Given an open or overdue loan, when I return it, then it gains a return timestamp, appears in history, and the copy is available. Given an already returned loan, when I return it again, then I receive a conflict and its timestamp is preserved. |
| FR-06 / P0 | I want to see who has each borrowed book. | Given active, overdue, and returned loans, when I open active loans, then active and overdue results show the copy, borrower and dates. Given a returned loan, when the list refreshes, then it disappears from active results. |

<!-- page -->

## 2. Functional requirements continued

| ID / Priority | Librarian user story | Given / When / Then acceptance criteria |
|---|---|---|
| FR-07 / P1 | I want a dashboard and history so I can monitor circulation. | Given persisted records, when I open the dashboard, then totals include available copies, open loans, overdue loans and borrowers. Total copies equal available plus on loan. Given historical or archived records, when I view history, then the linked title and borrower appear. |
| FR-08 / P1 | I want authorized staff access so records remain private. | Given approved credentials, when staff sign in, refresh, and sign out, then access follows the verified session. Given a missing or nonstaff identity, when calling private pages or the API, then access is denied. Given a direct anonymous or authenticated Data API request, when it reaches a protected object, then the database denies access. |
| FR-09 / P1 | I want usable screens so I can complete tasks confidently. | Given loading, empty, error, or invalid input states, when I use a list or form, then I receive legible feedback. Given a destructive operation, when I request it, then I confirm first. Given a keyboard or mobile device, when I navigate, then controls remain reachable. |
| FR-10 / P2 | I may want a circulation export. | Given an authorized operator, when an eventual export runs, then results are bounded, omit unnecessary personal information and neutralize spreadsheet formulas. Optional for this delivery. |

## 3. Non-functional requirements

| ID | Acceptance measure |
|---|---|
| NFR-01 Integrity | Foreign keys, due dates, immutable codes and the single-open-loan index hold under concurrent writes. |
| NFR-02 Security | Verified sessions, exact origin checks, input validation and protected Data API access. Review the application and history for secrets. |
| NFR-03 Performance | Paginate in SQL, use a default of 20 and a maximum of 100, and record sample local latency. |
| NFR-04 Usability | Keyboard controls, focus indicators, readable status, and no horizontal document overflow at 360 pixels. |
| NFR-05 Maintainability | Strict TypeScript, clear modules, reproducible dependency install and migrations. |
| NFR-06 Reliability | Unexpected errors are generic with a request ID. Critical state transitions and failure paths have repeatable tests. |
| NFR-07 Deployment | One Next.js Node runtime and Supabase project are sufficient for a later hosted demonstration. |
| NFR-08 Learning | Each student can explain the acceptance cases, source, database rules, tests, and real contribution history. |

<!-- page -->

## 4. Traceability and acceptance sign-off

| Instructor ID | Requirements | Evidence to review |
|---|---|---|
| C-01 | FR-01, FR-02 | Catalog browser workflow, API integration, validation unit tests |
| C-02 | FR-04, FR-05 | Circulation browser workflow, API integration, SQL assertions |
| C-03 | FR-04, NFR-01 | PostgreSQL concurrency test and partial unique index |
| C-04 | FR-06 | Active loans UI/API, borrower join, returned-history checks |
| C-05 | NFR-08 | Local Git history plus future genuine commits, pull requests and reviews from four accounts |
| C-06 | FR-01–FR-10, NFR-01–NFR-08 | Business requirements, test report, and sign-off |
| X-01 / X-02 | NFR-01, NFR-05, NFR-06 | Modular source, unit and database tests |
| X-03 / X-04 | NFR-05, NFR-08 | AI usage report and Next.js/PostgreSQL integration |
| X-05 | NFR-07 | Deployment runbook and future hosted acceptance evidence |

Current execution evidence belongs in the test report. Deployment and team collaboration evidence are recorded when those activities occur.

**Instructor / evaluator:** ______________________________________

**Team representative:** ______________________________________

**Acceptance date:** ______________________________________

**Decision and outstanding items**

____________________________________________________________________

____________________________________________________________________

____________________________________________________________________
