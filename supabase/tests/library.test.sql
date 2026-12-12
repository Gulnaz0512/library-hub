begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(16);

select has_table('public', 'books', 'physical copies exist');
select has_table('public', 'borrowers', 'members exist');
select has_table('public', 'loans', 'loans exist');
select has_index('public', 'loans', 'uq_loans_one_active_per_book', 'active-copy index exists');
select ok((select indisunique and indpred is not null from pg_index where indexrelid = 'public.uq_loans_one_active_per_book'::regclass), 'active-copy index is partial and unique');
select ok((select bool_and(relrowsecurity) from pg_class where oid in ('public.books'::regclass, 'public.borrowers'::regclass, 'public.loans'::regclass)), 'RLS enabled on all app tables');
select ok(not has_table_privilege('anon', 'public.books', 'select'), 'anonymous catalog table denied');
select ok(not has_table_privilege('authenticated', 'public.loan_details', 'select'), 'authenticated history view denied');
select ok(not has_function_privilege('authenticated', 'public.borrow_book(uuid,uuid,date)', 'execute'), 'direct borrow denied');
select ok(has_function_privilege('service_role', 'public.return_book(uuid)', 'execute'), 'server role can return');
select ok(not has_table_privilege('service_role','public.borrowers','delete'), 'server role cannot delete members');
select throws_ok($$select public.borrow_book(gen_random_uuid(), gen_random_uuid())$$, 'LH404', 'BOOK_NOT_FOUND', 'missing book fails');
select throws_ok($$select public.return_book(gen_random_uuid())$$, 'LH404', 'LOAN_NOT_FOUND', 'missing loan fails');
select throws_ok($$select public.delete_book(gen_random_uuid())$$, 'LH404', 'BOOK_NOT_FOUND', 'missing delete fails');
select lives_ok($$select public.dashboard_counts()$$, 'dashboard can be computed');
select ok((select overdue_loans <= active_loans and total_copies = available_copies + active_loans from public.dashboard_counts()), 'dashboard totals reconcile');

select * from finish();
rollback;
