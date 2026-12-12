create function public.business_today() returns date
language sql stable security invoker set search_path = ''
as $$ select (pg_catalog.now() at time zone 'Asia/Baku')::date $$;

create table public.books (
  id uuid primary key default gen_random_uuid(),
  accession_code text not null unique check (accession_code = upper(btrim(accession_code)) and char_length(accession_code) between 1 and 40),
  title text not null check (title = btrim(title) and char_length(title) between 1 and 200),
  author text not null check (author = btrim(author) and char_length(author) between 1 and 160),
  publication_year integer not null check (publication_year >= 1),
  isbn text check (isbn ~ '^([0-9]{9}[0-9X]|[0-9]{13})$'),
  category text check (category = btrim(category) and char_length(category) between 1 and 80),
  description text check (char_length(description) <= 2000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.borrowers (
  id uuid primary key default gen_random_uuid(),
  member_code text not null unique check (member_code = upper(btrim(member_code)) and char_length(member_code) between 1 and 40),
  full_name text not null check (full_name = btrim(full_name) and char_length(full_name) between 1 and 160),
  email text check (char_length(email) <= 254),
  phone text check (char_length(phone) <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.loans (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete restrict,
  borrower_id uuid not null references public.borrowers(id) on delete restrict,
  borrowed_at timestamptz not null default now(),
  due_date date not null,
  returned_at timestamptz check (returned_at >= borrowed_at),
  created_at timestamptz not null default now(),
  constraint loans_due_date_range check (
    due_date between (borrowed_at at time zone 'Asia/Baku')::date
      and (borrowed_at at time zone 'Asia/Baku')::date + 90
  )
);

create unique index uq_loans_one_active_per_book on public.loans (book_id) where returned_at is null;
create index ix_loans_borrower on public.loans (borrower_id, borrowed_at desc, id);
create index ix_loans_book_history on public.loans (book_id, borrowed_at desc, id);
create index ix_loans_active_due on public.loans (due_date) where returned_at is null;
create index ix_loans_borrowed_at on public.loans (borrowed_at desc, id);
create index ix_books_catalog_year on public.books (publication_year) where archived_at is null;
create index ix_books_catalog_title on public.books (title, id) where archived_at is null;
create index ix_borrowers_name on public.borrowers (full_name, id);

create function public.check_book() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.publication_year > extract(year from public.business_today()) + 1 then
    raise exception using errcode = 'LH422', message = 'PUBLICATION_YEAR_INVALID';
  end if;
  if tg_op = 'UPDATE' then
    if old.accession_code is distinct from new.accession_code then
      raise exception using errcode = 'LH409', message = 'ACCESSION_IMMUTABLE';
    end if;
    new.updated_at := pg_catalog.now();
  end if;
  return new;
end $$;
create trigger books_check before insert or update on public.books for each row execute function public.check_book();

create function public.check_borrower() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if old.member_code is distinct from new.member_code then
    raise exception using errcode = 'LH409', message = 'MEMBER_CODE_IMMUTABLE';
  end if;
  new.updated_at := pg_catalog.now();
  return new;
end $$;
create trigger borrowers_check before update on public.borrowers for each row execute function public.check_borrower();

alter table public.books enable row level security;
alter table public.borrowers enable row level security;
alter table public.loans enable row level security;

create view public.book_catalog with (security_invoker = true) as
select b.*,
  case when exists (select 1 from public.loans as l where l.book_id = b.id and l.returned_at is null)
    then 'borrowed' else 'available' end as availability
from public.books as b where b.archived_at is null;

create view public.loan_details with (security_invoker = true) as
select l.*, b.accession_code, b.title, r.member_code, r.full_name,
  case when l.returned_at is not null then 'returned'
       when l.due_date < public.business_today() then 'overdue'
       else 'active' end as status
from public.loans as l
join public.books as b on b.id = l.book_id
join public.borrowers as r on r.id = l.borrower_id;

-- Store wildcard literals as SQL parameters. Deliberately use strpos for search.
create function public.search_books(p_q text default null, p_year integer default null,
  p_availability text default null, p_category text default null)
returns setof public.book_catalog language sql stable security invoker set search_path = '' as $$
  select c.* from public.book_catalog as c
  where (p_q is null or strpos(lower(c.title), lower(p_q)) > 0 or strpos(lower(c.author), lower(p_q)) > 0)
    and (p_year is null or c.publication_year = p_year)
    and (p_availability is null or c.availability = p_availability)
    and (p_category is null or lower(c.category) = lower(p_category))
$$;

create function public.search_borrowers(p_q text default null)
returns setof public.borrowers language sql stable security invoker set search_path = '' as $$
  select r.* from public.borrowers as r
  where p_q is null or strpos(lower(r.full_name), lower(p_q)) > 0 or strpos(lower(r.member_code), lower(p_q)) > 0
$$;

create function public.search_loans(p_status text default 'active', p_q text default null,
  p_book_id uuid default null, p_borrower_id uuid default null)
returns setof public.loan_details language sql stable security invoker set search_path = '' as $$
  select l.* from public.loan_details as l
  where (p_status = 'all' or l.status = p_status or (p_status = 'active' and l.status = 'overdue'))
    and (p_q is null or strpos(lower(l.title), lower(p_q)) > 0
      or strpos(lower(l.full_name), lower(p_q)) > 0
      or strpos(lower(l.accession_code), lower(p_q)) > 0
      or strpos(lower(l.member_code), lower(p_q)) > 0)
    and (p_book_id is null or l.book_id = p_book_id)
    and (p_borrower_id is null or l.borrower_id = p_borrower_id)
$$;

create function public.dashboard_counts()
returns table(total_copies bigint, available_copies bigint, active_loans bigint, overdue_loans bigint, borrower_count bigint)
language sql stable security invoker set search_path = '' as $$
  select c.total, c.total - l.active, l.active, l.overdue, r.total
  from (select count(*) as total from public.books where archived_at is null) c
  cross join (select count(*) as active, count(*) filter (where due_date < public.business_today()) as overdue
    from public.loans where returned_at is null) l
  cross join (select count(*) as total from public.borrowers) r
$$;

create function public.borrow_book(p_book_id uuid, p_borrower_id uuid, p_due_date date default null)
returns public.loans language plpgsql security invoker set search_path = '' as $$
declare
  book public.books;
  loan public.loans;
  borrowed_time timestamptz;
  local_today date;
  requested_date date;
  constraint_id text;
begin
  select * into book from public.books where id = p_book_id for update;
  if not found then raise exception using errcode = 'LH404', message = 'BOOK_NOT_FOUND'; end if;
  if book.archived_at is not null then raise exception using errcode = 'LH409', message = 'BOOK_ARCHIVED'; end if;
  if not exists (select 1 from public.borrowers where id = p_borrower_id) then
    raise exception using errcode = 'LH404', message = 'BORROWER_NOT_FOUND';
  end if;
  borrowed_time := pg_catalog.clock_timestamp();
  local_today := (borrowed_time at time zone 'Asia/Baku')::date;
  requested_date := coalesce(p_due_date, local_today + 14);
  if requested_date not between local_today and local_today + 90 then
    raise exception using errcode = 'LH422', message = 'INVALID_DUE_DATE';
  end if;
  if exists (select 1 from public.loans where book_id = p_book_id and returned_at is null) then
    raise exception using errcode = 'LH409', message = 'BOOK_ALREADY_BORROWED';
  end if;
  insert into public.loans (book_id, borrower_id, borrowed_at, due_date)
  values (p_book_id, p_borrower_id, borrowed_time, requested_date) returning * into loan;
  return loan;
exception when unique_violation then
  get stacked diagnostics constraint_id = constraint_name;
  if constraint_id = 'uq_loans_one_active_per_book' then
    raise exception using errcode = 'LH409', message = 'BOOK_ALREADY_BORROWED';
  end if;
  raise;
end $$;

create function public.return_book(p_loan_id uuid)
returns public.loans language plpgsql security invoker set search_path = '' as $$
declare
  copy_id uuid;
  loan public.loans;
begin
  select book_id into copy_id from public.loans where id = p_loan_id;
  if not found then raise exception using errcode = 'LH404', message = 'LOAN_NOT_FOUND'; end if;
  perform 1 from public.books where id = copy_id for update;
  select * into loan from public.loans where id = p_loan_id for update;
  if not found then raise exception using errcode = 'LH404', message = 'LOAN_NOT_FOUND'; end if;
  if loan.returned_at is not null then raise exception using errcode = 'LH409', message = 'LOAN_ALREADY_RETURNED'; end if;
  update public.loans set returned_at = greatest(pg_catalog.clock_timestamp(), loan.borrowed_at)
    where id = p_loan_id returning * into loan;
  return loan;
end $$;

create function public.delete_book(p_book_id uuid)
returns table(id uuid, mode text) language plpgsql security invoker set search_path = '' as $$
declare
  book public.books;
begin
  select b.* into book from public.books b where b.id = p_book_id for update;
  if not found or book.archived_at is not null then raise exception using errcode = 'LH404', message = 'BOOK_NOT_FOUND'; end if;
  if exists (select 1 from public.loans where book_id = p_book_id and returned_at is null) then
    raise exception using errcode = 'LH409', message = 'BOOK_HAS_ACTIVE_LOAN';
  end if;
  if exists (select 1 from public.loans where book_id = p_book_id) then
    update public.books b set archived_at = pg_catalog.now() where b.id = p_book_id;
    return query select p_book_id, 'archived'::text;
  else
    delete from public.books b where b.id = p_book_id;
    return query select p_book_id, 'deleted'::text;
  end if;
end $$;

revoke all on public.books, public.borrowers, public.loans, public.book_catalog, public.loan_details
  from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.books to service_role;
grant select, insert, update on public.borrowers to service_role;
grant select, insert, update on public.loans to service_role;
grant select on public.book_catalog, public.loan_details to service_role;
revoke execute on function public.business_today(), public.check_book(), public.check_borrower(),
  public.search_books(text, integer, text, text), public.search_borrowers(text), public.search_loans(text, text, uuid, uuid),
  public.dashboard_counts(), public.borrow_book(uuid, uuid, date), public.return_book(uuid), public.delete_book(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.business_today(),
  public.search_books(text, integer, text, text), public.search_borrowers(text), public.search_loans(text, text, uuid, uuid),
  public.dashboard_counts(), public.borrow_book(uuid, uuid, date), public.return_book(uuid), public.delete_book(uuid)
  to service_role;
