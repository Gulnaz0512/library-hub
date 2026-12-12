# Team workflow

The generated baseline is AI-assisted. Confirm course rules about assisted baseline and student-owned development, disclose assistance and report each teammate’s genuine work. Use four separate GitHub accounts and one shared repository after the owner creates it.

| Member | Suggested independently owned task | Account / branch | PR / review evidence |
|---|---|---|---|
| 1 | Extend concurrency tests and review SQL lock order | | |
| 2 | Improve keyboard, mobile and accessible input feedback | | |
| 3 | Expand API and E2E acceptance cases and fix verified defects | | |
| 4 | Review CI and prepare a verified hosted demo | | |

Each student clones the shared repository, creates a branch with `git switch -c feat/<task>`, opens a PR after tests and a local commit, and requests a teammate review. Record requirement IDs, verification commands and AI involvement. The reviewer checks code, behavior and test coverage. The author explains tradeoffs during the course demonstration. Link real commits and reviews only once they exist. Keep the baseline history and use forward commits.
