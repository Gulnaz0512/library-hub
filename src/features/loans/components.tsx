'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useDeferredValue, useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { api, params, type PageResult } from '@/lib/api/browser';
import { addDays, businessDate } from '@/lib/dates';
import { useLibraryMutation } from '@/components/use-mutation';
import { Badge, Confirm, Feedback, ListState, Modal, Pagination, formatDate, formatInstant } from '@/components/ui';
import type { Book, Borrower, Loan } from '@/features/models';

export function LoanTable({ loans, onReturn }: { loans: Loan[]; onReturn?: (loan: Loan) => void }) {
  return <div className="table-wrap" tabIndex={0} aria-label="Loan records"><table>
    <thead><tr><th>Book / Copy</th><th>Borrower</th><th>Borrowed</th><th>Due date</th><th>Returned</th><th>Status</th>{onReturn && <th>Action</th>}</tr></thead>
    <tbody>{loans.map(loan => <tr key={loan.id}>
      <td><strong>{loan.title}</strong><small>{loan.accessionCode}</small></td>
      <td><Link className="record-link" href={'/borrowers/' + loan.borrowerId}>{loan.fullName}</Link><small>{loan.memberCode}</small></td>
      <td>{formatInstant(loan.borrowedAt)}</td><td>{formatDate(loan.dueDate)}</td>
      <td>{loan.returnedAt ? formatInstant(loan.returnedAt) : '—'}</td>
      <td><Badge value={loan.status} /></td>
      {onReturn && <td>{!loan.returnedAt && <button className="button secondary compact" onClick={() => onReturn(loan)}>Return</button>}</td>}
    </tr>)}</tbody>
  </table></div>;
}

type LendFields = { bookId: string; borrowerId: string; dueDate: string };

export function LendForm({ book, onClose, onSaved }: { book?: Book; onClose: () => void; onSaved: (message: string) => void }) {
  const pickerId = useId();
  const [bookSearch, setBookSearch] = useState('');
  const [borrowerSearch, setBorrowerSearch] = useState('');
  const bookQuery = useDeferredValue(bookSearch);
  const borrowerQuery = useDeferredValue(borrowerSearch);
  const today = businessDate();
  const { register, handleSubmit, resetField } = useForm<LendFields>({
    defaultValues: { bookId: book?.id ?? '', borrowerId: '', dueDate: addDays(today, 14) },
  });
  const books = useQuery({
    queryKey: ['lend-books', bookQuery],
    queryFn: ({ signal }) => api<PageResult<Book>>('/books' + params({ q: bookQuery, availability: 'available', pageSize: 40 }), 'GET', undefined, signal),
    enabled: !book,
  });
  const borrowers = useQuery({
    queryKey: ['lend-borrowers', borrowerQuery],
    queryFn: ({ signal }) => api<PageResult<Borrower>>('/borrowers' + params({ q: borrowerQuery, pageSize: 40 }), 'GET', undefined, signal),
  });
  const mutation = useLibraryMutation(
    (values: LendFields) => api('/loans', 'POST', { ...values, dueDate: values.dueDate || undefined }),
    () => onSaved('Loan created.'),
  );
  const bookOptions = books.data?.data ?? [];
  const borrowerOptions = borrowers.data?.data ?? [];

  return <Modal title="Lend book" onClose={onClose} busy={mutation.isPending}>
    <form className="stack" onSubmit={handleSubmit(value => mutation.mutate(value))}>
      {book ? <p className="selection"><strong>{book.title}</strong><small>{book.accessionCode}</small></p> : <>
        <label>Search available books<input type="search" maxLength={120} value={bookSearch} onChange={event => {
          setBookSearch(event.target.value); resetField('bookId');
        }} /></label>
        <div className="grid gap-1.5">
          <label htmlFor={pickerId + '-book'}>Available copy</label>
          <select id={pickerId + '-book'} {...register('bookId')} required disabled={books.isPending || !!books.error}>
            <option value="">{books.isPending ? 'Loading copies…' : bookOptions.length ? 'Select a copy' : 'No matching copies'}</option>
            {bookOptions.map(row => <option value={row.id} key={row.id}>{row.title} · {row.accessionCode}</option>)}
          </select>
        </div>
        {(books.data?.meta.total ?? 0) > 40 && <small className="muted">Refine the search to see other copies.</small>}
      </>}
      <label>Search borrowers<input type="search" maxLength={120} value={borrowerSearch} onChange={event => {
        setBorrowerSearch(event.target.value); resetField('borrowerId');
      }} /></label>
      <div className="grid gap-1.5">
        <label htmlFor={pickerId + '-borrower'}>Borrower</label>
        <select id={pickerId + '-borrower'} {...register('borrowerId')} required disabled={borrowers.isPending || !!borrowers.error}>
          <option value="">{borrowers.isPending ? 'Loading borrowers…' : borrowerOptions.length ? 'Select a borrower' : 'No matching borrowers'}</option>
          {borrowerOptions.map(row => <option value={row.id} key={row.id}>{row.fullName} · {row.memberCode}</option>)}
        </select>
      </div>
      {(borrowers.data?.meta.total ?? 0) > 40 && <small className="muted">Refine the search to see other borrowers.</small>}
      <label>Due date<input {...register('dueDate')} type="date" min={today} max={addDays(today, 90)} /></label>
      <Feedback message={mutation.error?.message ?? books.error?.message ?? borrowers.error?.message} error />
      <footer className="form-actions"><button type="button" className="button secondary" disabled={mutation.isPending} onClick={onClose}>Cancel</button>
        <button className="button primary" disabled={mutation.isPending || !borrowerOptions.length || !book && !bookOptions.length}>{mutation.isPending ? 'Lending…' : 'Lend book'}</button></footer>
    </form>
  </Modal>;
}

export function ReturnDialog({ loan, close, saved }: { loan: Loan; close: () => void; saved: (message: string) => void }) {
  const mutation = useLibraryMutation(() => api('/loans/' + loan.id + '/return', 'POST'), () => saved('Return recorded.'));
  return <Confirm title="Return this copy?" detail={loan.title + ' · ' + loan.accessionCode + ' will become available again.'}
    label="Confirm return" busy={mutation.isPending} failure={mutation.error?.message} onClose={close}
    onConfirm={() => mutation.mutate(undefined)} />;
}

export function LoanHistory({ path, borrower }: { path: string; borrower?: boolean }) {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Loan | null>(null);
  const [message, setMessage] = useState('');
  const query = useQuery({
    queryKey: ['history', path, page],
    queryFn: ({ signal }) => api<PageResult<Loan>>(path + params({ page }), 'GET', undefined, signal),
  });
  return <section className="panel">
    <header className="panel-title"><div><h2>Loan history</h2><p>{borrower ? 'Current and past loans for this borrower.' : 'Circulation records for this physical copy.'}</p></div></header>
    <Feedback message={message} />
    <ListState pending={query.isPending} error={query.error} empty={!query.data?.data.length} emptyText="No loans have been recorded." retry={query.refetch}>
      {query.data && <LoanTable loans={query.data.data} onReturn={setSelected} />}
    </ListState>
    {query.data && <Pagination meta={query.data.meta} change={setPage} />}
    {selected && <ReturnDialog loan={selected} close={() => setSelected(null)} saved={notice => { setMessage(notice); setSelected(null); }} />}
  </section>;
}
