'use client';

import { useForm } from 'react-hook-form';
import { api, RequestError } from '@/lib/api/browser';
import { useLibraryMutation } from '@/components/use-mutation';
import { Feedback, FieldError, Modal } from '@/components/ui';
import { currentPublicationYear } from '@/lib/dates';
import type { Book } from '@/features/models';

type Entry = { accessionCode: string; title: string; author: string; publicationYear: number; isbn: string; category: string; description: string };

export function BookForm({ book, onClose, onSaved }: { book?: Book; onClose: () => void; onSaved: (message: string) => void }) {
  const { register, handleSubmit, setError, formState: { errors } } = useForm<Entry>({
    defaultValues: { accessionCode: book?.accessionCode ?? '', title: book?.title ?? '', author: book?.author ?? '',
      publicationYear: book?.publicationYear, isbn: book?.isbn ?? '', category: book?.category ?? '', description: book?.description ?? '' },
  });
  const mutation = useLibraryMutation(
    (values: Entry) => {
      const { accessionCode, ...fields } = values;
      return book ? api('/books/' + book.id, 'PATCH', fields) : api('/books', 'POST', { accessionCode, ...fields });
    },
    () => onSaved(book ? 'Book updated.' : 'Book added to the catalog.'),
  );

  return <Modal title={book ? 'Edit book' : 'Add book'} onClose={onClose} busy={mutation.isPending}>
    <form className="stack" aria-label={book ? 'Edit book' : 'Add book'} onSubmit={handleSubmit(async value => {
      try { await mutation.mutateAsync(value); }
      catch (error) {
        if (error instanceof RequestError) for (const [key, messages] of Object.entries(error.fieldErrors)) {
          setError(key as keyof Entry, { message: messages[0] });
        }
      }
    })}>
      <div className="form-grid">
        <label>Accession code<input {...register('accessionCode')} required maxLength={40} readOnly={!!book} /><FieldError error={errors.accessionCode?.message} /></label>
        <label>Publication year<input {...register('publicationYear', { valueAsNumber: true })} type="number" min="1" max={currentPublicationYear()} required /><FieldError error={errors.publicationYear?.message} /></label>
      </div>
      <label>Title<input {...register('title')} required maxLength={200} /><FieldError error={errors.title?.message} /></label>
      <label>Author<input {...register('author')} required maxLength={160} /><FieldError error={errors.author?.message} /></label>
      <div className="form-grid">
        <label>Category<input {...register('category')} maxLength={80} /><FieldError error={errors.category?.message} /></label>
        <label>ISBN<input {...register('isbn')} maxLength={40} /><FieldError error={errors.isbn?.message} /></label>
      </div>
      <label>Description<textarea {...register('description')} rows={3} maxLength={2000} /><FieldError error={errors.description?.message} /></label>
      <Feedback message={mutation.error?.message} error />
      <footer className="form-actions"><button className="button secondary" type="button" onClick={onClose} disabled={mutation.isPending}>Cancel</button>
        <button className="button primary" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save book'}</button></footer>
    </form>
  </Modal>;
}
