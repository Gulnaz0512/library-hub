'use client';

import { useQuery } from '@tanstack/react-query';
import { BookPlus, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Badge, Confirm, Feedback, ListState, PageTitle, Pagination } from '@/components/ui';
import { useLibraryMutation } from '@/components/use-mutation';
import { api, params, type PageResult, type Resource } from '@/lib/api/browser';
import { currentPublicationYear } from '@/lib/dates';
import type { Book } from '@/features/models';
import { LendForm, LoanHistory } from '@/features/loans/components';
import { BookForm } from './form';

const initialFilters = { q: '', year: '', category: '', availability: 'all', sort: 'title' };

function DeleteBook({ book, close, saved }: { book: Book; close: () => void; saved: (notice: string) => void }) {
  const mutation = useLibraryMutation(
    () => api<Resource<{ mode: 'deleted' | 'archived' }>>('/books/' + book.id, 'DELETE'),
    response => saved(response.data.mode === 'archived' ? 'Book archived. Loan history was preserved.' : 'Book deleted.'),
  );
  return <Confirm title="Delete this book?" detail={'This removes ' + book.title + ' (' + book.accessionCode + ') from the catalog.'}
    label="Delete book" busy={mutation.isPending} failure={mutation.error?.message} onClose={close}
    onConfirm={() => mutation.mutate(undefined)} danger />;
}

export function Catalog({ add = false }: { add?: boolean }) {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(add);
  const [selected, setSelected] = useState<{ book: Book; action: 'edit' | 'lend' | 'delete' }>();
  const [notice, setNotice] = useState('');
  const result = useQuery({
    queryKey: ['books', filters, page],
    queryFn: ({ signal }) => api<PageResult<Book>>('/books' + params({ ...filters, page }), 'GET', undefined, signal),
  });
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setPage(1);
    setFilters({
      q: String(values.get('q')), year: String(values.get('year')), category: String(values.get('category')),
      availability: String(values.get('availability')), sort: String(values.get('sort')),
    });
  }
  function saved(message: string) { setNotice(message); setShowAdd(false); setSelected(undefined); }
  return <>
    <PageTitle title="Books" description="Browse and manage physical copies in the collection."
      action={<button className="button primary" onClick={() => setShowAdd(true)}><BookPlus size={18} /> Add book</button>} />
    <section className="panel">
      <form className="filters" onSubmit={search} onReset={() => { setFilters(initialFilters); setPage(1); }}>
        <label className="search-field">Title or author<input type="search" name="q" placeholder="Search the catalog" maxLength={120} /></label>
        <label>Year<input name="year" type="number" min="1" max={currentPublicationYear()} placeholder="Any year" /></label>
        <label>Category<input name="category" maxLength={80} placeholder="Any category" /></label>
        <label>Availability<select name="availability"><option value="all">All copies</option><option value="available">Available</option><option value="borrowed">Borrowed</option></select></label>
        <label>Sort<select name="sort"><option value="title">Title A–Z</option><option value="title-desc">Title Z–A</option><option value="newest">Newest</option><option value="year">Year</option></select></label>
        <div className="actions"><button className="button primary"><Search size={17} /> Search</button><button className="button secondary" type="reset">Reset</button></div>
      </form>
      <Feedback message={notice} />
      <ListState pending={result.isPending} error={result.error} empty={!result.data?.data.length}
        emptyText="No books match. Adjust the filters or add a physical copy." retry={result.refetch}>
        <div className="table-wrap" tabIndex={0} aria-label="Book catalog"><table>
          <thead><tr><th>Title / Accession</th><th>Author</th><th>Year</th><th>Category</th><th>Availability</th><th>Actions</th></tr></thead>
          <tbody>{result.data?.data.map(book => <tr key={book.id}>
            <td><Link className="record-link" href={'/books/' + book.id}>{book.title}</Link><small>{book.accessionCode}</small></td>
            <td>{book.author}</td><td>{book.publicationYear}</td><td>{book.category ?? '—'}</td><td><Badge value={book.availability} /></td>
            <td><div className="actions"><button className="button secondary compact" onClick={() => setSelected({ book, action: 'edit' })}>Edit</button>
              {book.availability === 'available' && <>
                <button className="button secondary compact" onClick={() => setSelected({ book, action: 'lend' })}>Lend</button>
                <button className="button secondary compact" onClick={() => setSelected({ book, action: 'delete' })}>Delete</button>
              </>}
            </div></td>
          </tr>)}</tbody>
        </table></div>
      </ListState>
      {result.data && <Pagination meta={result.data.meta} change={setPage} />}
    </section>
    {(showAdd || selected?.action === 'edit') && <BookForm book={selected?.book} onClose={() => { setSelected(undefined); setShowAdd(false); }} onSaved={saved} />}
    {selected?.action === 'lend' && <LendForm book={selected.book} onClose={() => setSelected(undefined)} onSaved={saved} />}
    {selected?.action === 'delete' && <DeleteBook book={selected.book} close={() => setSelected(undefined)} saved={saved} />}
  </>;
}

export function BookDetail({ id }: { id: string }) {
  const [mode, setMode] = useState<'edit' | 'lend' | 'delete'>();
  const [notice, setNotice] = useState('');
  const router = useRouter();
  const query = useQuery({
    queryKey: ['book', id],
    queryFn: ({ signal }) => api<Resource<Book>>('/books/' + id, 'GET', undefined, signal),
  });
  const book = query.data?.data;
  function saved(message: string) { setNotice(message); setMode(undefined); }
  return <ListState pending={query.isPending} error={query.error} empty={!book} emptyText="Book unavailable." retry={query.refetch}>
    {book && <>
      <PageTitle title={book.title} description={book.author + ' · ' + book.publicationYear} parent="Books"
        action={<div className="actions"><button className="button secondary" onClick={() => setMode('edit')}>Edit book</button>
          {book.availability === 'available' && <><button className="button secondary" onClick={() => setMode('delete')}>Delete</button>
            <button className="button primary" onClick={() => setMode('lend')}>Lend book</button></>}</div>} />
      <Feedback message={notice} />
      <section className="panel detail-card"><h2>Copy details</h2>
        <dl><div><dt>Accession code</dt><dd>{book.accessionCode}</dd></div><div><dt>Availability</dt><dd><Badge value={book.availability} /></dd></div>
          <div><dt>Category</dt><dd>{book.category ?? '—'}</dd></div><div><dt>ISBN</dt><dd>{book.isbn ?? '—'}</dd></div></dl>
        {book.description && <p>{book.description}</p>}
      </section>
      <LoanHistory path={'/books/' + id + '/loans'} />
      {mode === 'edit' && <BookForm book={book} onClose={() => setMode(undefined)} onSaved={saved} />}
      {mode === 'lend' && <LendForm book={book} onClose={() => setMode(undefined)} onSaved={saved} />}
    </>}
    {mode === 'delete' && book && <DeleteBook book={book} close={() => setMode(undefined)} saved={() => router.replace('/books')} />}
  </ListState>;
}
