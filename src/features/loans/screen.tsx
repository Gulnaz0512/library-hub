'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Search } from 'lucide-react';
import { useState } from 'react';
import { Feedback, ListState, PageTitle, Pagination } from '@/components/ui';
import { api, params, type PageResult } from '@/lib/api/browser';
import type { Loan } from '@/features/models';
import { LendForm, LoanTable, ReturnDialog } from './components';

const statuses = ['active', 'overdue', 'returned', 'all'] as const;

export function Loans({ lend = false }: { lend?: boolean }) {
  const [status, setStatus] = useState<typeof statuses[number]>('active');
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [showLend, setShowLend] = useState(lend);
  const [returning, setReturning] = useState<Loan | null>(null);
  const [notice, setNotice] = useState('');
  const query = useQuery({
    queryKey: ['loans', status, page, q],
    queryFn: ({ signal }) => api<PageResult<Loan>>('/loans' + params({ status, page, q }), 'GET', undefined, signal),
  });
  return <>
    <PageTitle title="Loans" description="Track current loans, overdue copies, and returns."
      action={<button className="button primary" onClick={() => setShowLend(true)}><ArrowUpRight size={18} /> Lend book</button>} />
    <section className="panel">
      <div className="status-switch" aria-label="Loan status">{statuses.map(value =>
        <button key={value} className="status-option" aria-pressed={status === value} onClick={() => { setPage(1); setStatus(value); }}>{value}</button>)}</div>
      <form className="filters short" onSubmit={event => {
        event.preventDefault(); setPage(1); setQ(String(new FormData(event.currentTarget).get('q')));
      }} onReset={() => { setPage(1); setQ(''); }}>
        <label className="search-field">Book or borrower<input type="search" name="q" placeholder="Search by name, title, or code" maxLength={120} /></label>
        <div className="actions"><button className="button primary"><Search size={17} /> Search</button><button className="button secondary" type="reset">Reset</button></div>
      </form>
      <Feedback message={notice} />
      <ListState pending={query.isPending} error={query.error} empty={!query.data?.data.length} emptyText="No loans match the selected filters." retry={query.refetch}>
        {query.data && <LoanTable loans={query.data.data} onReturn={setReturning} />}
      </ListState>
      {query.data && <Pagination meta={query.data.meta} change={setPage} />}
    </section>
    {showLend && <LendForm onClose={() => setShowLend(false)} onSaved={message => { setShowLend(false); setNotice(message); }} />}
    {returning && <ReturnDialog loan={returning} close={() => setReturning(null)} saved={message => { setReturning(null); setNotice(message); }} />}
  </>;
}
