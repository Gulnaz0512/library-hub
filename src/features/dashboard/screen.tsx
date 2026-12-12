'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, BookCheck, BookOpen, BookPlus, Clock, LibraryBig, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { ListState, PageTitle } from '@/components/ui';
import { Button } from '@/components/button';
import { api, type PageResult, type Resource } from '@/lib/api/browser';
import { LoanTable } from '@/features/loans/components';
import type { Dashboard, Loan } from '@/features/models';

const metrics = [
  { label: 'Catalog copies', key: 'totalCopies', Icon: LibraryBig, tone: 'slate' },
  { label: 'Available', key: 'availableCopies', Icon: BookCheck, tone: 'green' },
  { label: 'On loan', key: 'activeLoans', Icon: BookOpen, tone: 'blue' },
  { label: 'Overdue', key: 'overdueLoans', Icon: Clock, tone: 'amber' },
  { label: 'Borrowers', key: 'borrowerCount', Icon: UsersRound, tone: 'slate' },
] as const;

export function DashboardScreen() {
  const stats = useQuery({ queryKey: ['dashboard'], queryFn: ({ signal }) => api<Resource<Dashboard>>('/dashboard', 'GET', undefined, signal) });
  const recent = useQuery({ queryKey: ['dashboard-loans'], queryFn: ({ signal }) => api<PageResult<Loan>>('/loans?status=active&pageSize=5', 'GET', undefined, signal) });
  return <>
    <PageTitle title="Dashboard" description="A snapshot of your library’s collection and circulation."
      action={<div className="actions"><Button asChild variant="secondary"><Link href="/books?add=1"><BookPlus size={18} /> Add book</Link></Button>
        <Button asChild><Link href="/loans?lend=1"><ArrowUpRight size={18} /> Lend book</Link></Button></div>} />
    <ListState pending={stats.isPending} error={stats.error} empty={!stats.data} emptyText="Metrics are unavailable." retry={stats.refetch}>
      <div className="metrics">{metrics.map(({ label, key, Icon, tone }) => <article className="metric" key={key}>
        <span className={'metric-icon ' + tone}><Icon size={20} /></span><p>{label}</p><strong>{stats.data?.data[key]}</strong>
        {key === 'overdueLoans' && <small>Included in loans</small>}
      </article>)}</div>
    </ListState>
    <section className="panel">
      <header className="panel-title"><div><h2>Recent active loans</h2><p>A loan becomes overdue after its due date ends in Asia/Baku.</p></div>
        <Link className="button secondary" href="/loans">View loans <ArrowRight size={16} /></Link></header>
      <ListState pending={recent.isPending} error={recent.error} empty={!recent.data?.data.length} emptyText="There are no active loans." retry={recent.refetch}>
        {recent.data && <LoanTable loans={recent.data.data} />}
      </ListState>
    </section>
  </>;
}
