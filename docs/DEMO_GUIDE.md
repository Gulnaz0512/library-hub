# Demonstration guide

Allow approximately seven minutes. Start the local services in the README and verify the staff session. Use the seeded fictional catalog and member names. Keep the local setup available during any future hosted demonstration.

1. Show the dashboard and explain why overdue loans are part of on-loan copies. Point out the Baku due-date rule.
2. In Books, add “The Lantern Atlas” by “Mira Vale” with code `DEMO-701` and year 2021. Search by title, author and year. Edit the description. Optionally add a second physical copy with a distinct accession code.
3. Open Borrowers and register “Iona Reed” with member code `DEMO-701`, or use fictional seed member `MEM-101`. Explain that borrowers are library records.
4. Lend the available copy from Books. Show the active loan with borrower and due date. Explain which SQL index prevents simultaneous borrowing and show the concurrency test result in the test report. Re-run it only against the isolated local database.
5. Return the copy from Loans. Open the Returned filter and borrower history. Delete the previously lent copy and verify that it disappears from catalog while history remains. If time allows, delete the unused second copy and explain why it is removed entirely.
6. Show the ERD, then show `git log --oneline --graph --all`. Present each student’s own contribution and real PR evidence once available.

Check that credentials and cookies are hidden before sharing your screen. Review the [oral study questions](STUDY_GUIDE.md). Keep the test report and files available even if the network is down.

![LibraryHub sign-in screen captured from the local production smoke check](screenshots/sign-in.png)
