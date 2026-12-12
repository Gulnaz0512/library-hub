insert into public.books (accession_code, title, author, publication_year, category, description) values
  ('LH-1001', 'The Map of Small Harbors', 'Mira Vale', 2021, 'Fiction', 'A fictional collection of stories set in coastal towns.'),
  ('LH-1002', 'The Map of Small Harbors', 'Mira Vale', 2021, 'Fiction', 'Second physical copy.'),
  ('LH-1003', 'A Field Guide to Cloud Gardens', 'Tarin Moss', 2018, 'Science', 'Illustrated notes from an imaginary research garden.'),
  ('LH-1004', 'Letters from the North Stair', 'Nara Finch', 2016, 'Fiction', null),
  ('LH-1005', 'Designing Quiet Rooms', 'Jules Rowan', 2023, 'Design', null)
on conflict (accession_code) do nothing;

insert into public.borrowers (member_code, full_name, email) values
  ('MEM-101', 'Elsie Brook', 'elsie@example.invalid'),
  ('MEM-102', 'Orin Lake', 'orin@example.invalid'),
  ('MEM-103', 'Perrin Snow', null)
on conflict (member_code) do nothing;

insert into public.loans (book_id, borrower_id, borrowed_at, due_date, returned_at)
select b.id, r.id, v.borrowed_at, v.due_date, v.returned_at
from (values
  ('LH-1002', 'MEM-101', now() - interval '3 days', public.business_today() + 11, null::timestamptz),
  ('LH-1003', 'MEM-102', now() - interval '17 days', public.business_today() - 3, null::timestamptz),
  ('LH-1004', 'MEM-103', now() - interval '21 days', public.business_today() - 7, now() - interval '10 days')
) as v(accession, member, borrowed_at, due_date, returned_at)
join public.books b on b.accession_code = v.accession
join public.borrowers r on r.member_code = v.member
where not exists (select 1 from public.loans l where l.book_id = b.id);
