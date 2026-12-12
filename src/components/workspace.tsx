'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ArrowLeftRight, BookOpen, LayoutDashboard, LibraryBig, LogOut, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';

const links = [
  { href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/books', label: 'Books', Icon: BookOpen },
  { href: '/borrowers', label: 'Borrowers', Icon: UsersRound },
  { href: '/loans', label: 'Loans', Icon: ArrowLeftRight },
];

export function Workspace({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 15_000, retry: false } } }));
  return <QueryClientProvider client={client}>
    <div className="workspace">
      <aside className="sidebar">
        <Link href="/dashboard" className="brand"><span className="brand-icon"><LibraryBig size={21} /></span><span>LibraryHub<small>Staff workspace</small></span></Link>
        <nav aria-label="Main navigation">{links.map(({ href, label, Icon }) => {
          const current = pathname === href || pathname.startsWith(href + '/');
          return <Link key={href} href={href} aria-current={current ? 'page' : undefined}><Icon size={18} />{label}</Link>;
        })}</nav>
        <form action="/api/v1/auth/sign-out" method="post"><button className="sign-out"><LogOut size={17} /> Sign out</button></form>
      </aside>
      <main className="workspace-main" id="content">{children}</main>
    </div>
  </QueryClientProvider>;
}
