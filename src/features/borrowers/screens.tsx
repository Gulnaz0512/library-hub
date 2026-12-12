'use client';

import { useQuery } from '@tanstack/react-query';
import { Search, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Feedback, ListState, PageTitle, Pagination } from '@/components/ui';
import { api, params, type PageResult, type Resource } from '@/lib/api/browser';
import { LoanHistory } from '@/features/loans/components';
import type { Borrower } from '@/features/models';
import { BorrowerForm } from './form';

export function Borrowers() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Borrower | 'new'>();
  const [notice, setNotice] = useState('');
  const query = useQuery({
    queryKey: ['borrowers', q, page],
    queryFn: ({ signal }) => api<PageResult<Borrower>>('/borrowers' + params({ q, page }), 'GET', undefined, signal),
  });
  return <>
    <PageTitle title="Borrowers" description="Manage membership records and view each borrower’s circulation history."
      action={<button className="button primary" onClick={() => setEditing('new')}><UserPlus size={18} /> Add borrower</button>} />
    <section className="panel">
      <form className="filters short" onSubmit={event => {
        event.preventDefault(); setPage(1); setQ(String(new FormData(event.currentTarget).get('q')));
      }} onReset={() => { setPage(1); setQ(''); }}>
        <label className="search-field">Name or member code<input type="search" name="q" placeholder="Search borrowers" maxLength={120} /></label>
        <div className="actions"><button className="button primary"><Search size={17} /> Search</button><button className="button secondary" type="reset">Reset</button></div>
      </form>
      <Feedback message={notice} />
      <ListState pending={query.isPending} error={query.error} empty={!query.data?.data.length} emptyText="No borrowers match. Try a different name or code." retry={query.refetch}>
        <div className="table-wrap" aria-label="Borrower list" tabIndex={0}><table>
          <thead><tr><th>Name / Member code</th><th>Email</th><th>Phone</th><th>Action</th></tr></thead>
          <tbody>{query.data?.data.map(borrower => <tr key={borrower.id}>
            <td><Link className="record-link" href={'/borrowers/' + borrower.id}>{borrower.fullName}</Link><small>{borrower.memberCode}</small></td>
            <td>{borrower.email ?? '—'}</td><td>{borrower.phone ?? '—'}</td>
            <td><button className="button secondary compact" onClick={() => setEditing(borrower)}>Edit</button></td>
          </tr>)}</tbody>
        </table></div>
      </ListState>
      {query.data && <Pagination meta={query.data.meta} change={setPage} />}
    </section>
    {editing && <BorrowerForm borrower={editing === 'new' ? undefined : editing} onClose={() => setEditing(undefined)}
      onSaved={message => { setNotice(message); setEditing(undefined); }} />}
  </>;
}

export function BorrowerDetail({ id }: { id: string }) {
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const query = useQuery({
    queryKey: ['borrower', id],
    queryFn: ({ signal }) => api<Resource<Borrower>>('/borrowers/' + id, 'GET', undefined, signal),
  });
  const borrower = query.data?.data;
  return <ListState pending={query.isPending} error={query.error} empty={!borrower} emptyText="Borrower unavailable." retry={query.refetch}>
    {borrower && <>
      <PageTitle title={borrower.fullName} description={'Member ' + borrower.memberCode} parent="Borrowers"
        action={<button className="button secondary" onClick={() => setEditing(true)}>Edit borrower</button>} />
      <Feedback message={notice} />
      <section className="panel detail-card"><h2>Contact details</h2><dl>
        <div><dt>Email</dt><dd>{borrower.email ?? '—'}</dd></div><div><dt>Phone</dt><dd>{borrower.phone ?? '—'}</dd></div>
      </dl></section>
      <LoanHistory path={'/borrowers/' + id + '/loans'} borrower />
      {editing && <BorrowerForm borrower={borrower} onClose={() => setEditing(false)}
        onSaved={message => { setNotice(message); setEditing(false); }} />}
    </>}
  </ListState>;
}
