\set ON_ERROR_STOP on
begin;
set local role service_role;
do $$
declare
  copy uuid;
  other uuid;
  member uuid;
  issued public.loans;
  received public.loans;
  returned_at_original timestamptz;
  matches integer;
  has_two boolean;
begin
  insert into public.books(accession_code, title, author, publication_year)
    values ('TEST-PG-1', 'A 100%_copy', 'Fictional Writer', 2000) returning id into copy;
  insert into public.books(accession_code, title, author, publication_year)
    values ('TEST-PG-2', 'A 100xycopy', 'Fictional Writer', 2001) returning id into other;
  insert into public.borrowers(member_code, full_name)
    values ('TEST-PG-1', 'Fictional Member') returning id into member;
  select count(*) into matches from public.search_books('%_', 2000, 'available');
  assert matches = 1, 'literal search marks only the intended title';
  begin
    insert into public.books(accession_code, title, author, publication_year) values ('TEST-PG-1', 'Duplicate', 'Fictional Writer', 2000);
    raise exception 'duplicate book accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.borrowers set member_code = 'CHANGED' where id = member;
    raise exception 'member code changed';
  exception when sqlstate 'LH409' then assert sqlerrm = 'MEMBER_CODE_IMMUTABLE';
  end;
  begin
    update public.books set accession_code = 'CHANGED' where id = copy;
    raise exception 'accession code changed';
  exception when sqlstate 'LH409' then assert sqlerrm = 'ACCESSION_IMMUTABLE';
  end;
  begin
    update public.books set publication_year = 9999 where id = copy;
    raise exception 'invalid year accepted';
  exception when sqlstate 'LH422' then assert sqlerrm = 'PUBLICATION_YEAR_INVALID';
  end;
  begin
    insert into public.loans(book_id, borrower_id, due_date) values (gen_random_uuid(), member, public.business_today());
    raise exception 'orphan loan accepted';
  exception when foreign_key_violation then null;
  end;
  begin
    perform public.borrow_book(copy, member, public.business_today() + 91);
    raise exception 'due date out of bounds accepted';
  exception when sqlstate 'LH422' then assert sqlerrm = 'INVALID_DUE_DATE';
  end;
  issued := public.borrow_book(copy, member);
  assert issued.due_date = (issued.borrowed_at at time zone 'Asia/Baku')::date + 14, 'default due date';
  begin
    perform public.borrow_book(copy, member);
    raise exception 'duplicate borrow accepted';
  exception when sqlstate 'LH409' then assert sqlerrm = 'BOOK_ALREADY_BORROWED';
  end;
  begin
    insert into public.loans(book_id, borrower_id, due_date) values (copy, member, public.business_today());
    raise exception 'partial index failed';
  exception when unique_violation then null;
  end;
  begin
    perform public.delete_book(copy);
    raise exception 'active copy deleted';
  exception when sqlstate 'LH409' then assert sqlerrm = 'BOOK_HAS_ACTIVE_LOAN';
  end;
  received := public.return_book(issued.id);
  returned_at_original := received.returned_at;
  assert returned_at_original is not null, 'return timestamp';
  begin
    perform public.return_book(issued.id);
    raise exception 'repeat return accepted';
  exception when sqlstate 'LH409' then assert sqlerrm = 'LOAN_ALREADY_RETURNED';
  end;
  assert (select returned_at from public.loans where id = issued.id) = returned_at_original, 'return timestamp never changes';
  assert (select mode from public.delete_book(copy)) = 'archived', 'archive preserves history';
  assert not exists (select 1 from public.book_catalog where id = copy), 'archived copy absent from catalog';
  assert exists (select 1 from public.search_loans('returned', null, copy, member) where id = issued.id), 'archived history available';
  begin
    perform public.borrow_book(copy, member);
    raise exception 'archived copy borrowed';
  exception when sqlstate 'LH409' then assert sqlerrm = 'BOOK_ARCHIVED';
  end;
  assert (select mode from public.delete_book(other)) = 'deleted', 'unused copy deleted';
  select available_copies + active_loans = total_copies and overdue_loans <= active_loans into has_two from public.dashboard_counts();
  assert has_two, 'dashboard identities hold';
end $$;
set local role anon;
do $$
begin
  begin
    perform 1 from public.books;
    raise exception 'anonymous can inspect books';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.dashboard_counts();
    raise exception 'anonymous can execute dashboard counts';
  exception when insufficient_privilege then null;
  end;
end $$;
set local role authenticated;
do $$
begin
  begin
    perform 1 from public.loan_details;
    raise exception 'authenticated can inspect loan view';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.borrow_book(gen_random_uuid(), gen_random_uuid());
    raise exception 'authenticated can execute borrow';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
