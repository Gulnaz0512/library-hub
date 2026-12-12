'use client';

import { useForm } from 'react-hook-form';
import { api, RequestError } from '@/lib/api/browser';
import { useLibraryMutation } from '@/components/use-mutation';
import { Feedback, FieldError, Modal } from '@/components/ui';
import type { Borrower } from '@/features/models';

type Entry = { memberCode: string; fullName: string; email: string; phone: string };

export function BorrowerForm({ borrower, onClose, onSaved }: { borrower?: Borrower; onClose: () => void; onSaved: (message: string) => void }) {
  const { register, handleSubmit, setError, formState: { errors } } = useForm<Entry>({
    defaultValues: { memberCode: borrower?.memberCode ?? '', fullName: borrower?.fullName ?? '',
      email: borrower?.email ?? '', phone: borrower?.phone ?? '' },
  });
  const mutation = useLibraryMutation(
    (values: Entry) => {
      const { memberCode, ...fields } = values;
      return borrower ? api('/borrowers/' + borrower.id, 'PATCH', fields) : api('/borrowers', 'POST', { memberCode, ...fields });
    },
    () => onSaved(borrower ? 'Borrower updated.' : 'Borrower registered.'),
  );

  return <Modal title={borrower ? 'Edit borrower' : 'Add borrower'} onClose={onClose} busy={mutation.isPending}>
    <form className="stack" aria-label={borrower ? 'Edit borrower' : 'Add borrower'} onSubmit={handleSubmit(async value => {
      try { await mutation.mutateAsync(value); }
      catch (error) {
        if (error instanceof RequestError) for (const [key, messages] of Object.entries(error.fieldErrors)) {
          setError(key as keyof Entry, { message: messages[0] });
        }
      }
    })}>
      <label>Member code<input {...register('memberCode')} required maxLength={40} readOnly={!!borrower} /><FieldError error={errors.memberCode?.message} /></label>
      <label>Full name<input {...register('fullName')} required maxLength={160} /><FieldError error={errors.fullName?.message} /></label>
      <label>Email<input {...register('email')} type="email" maxLength={254} /><FieldError error={errors.email?.message} /></label>
      <label>Phone<input {...register('phone')} type="tel" maxLength={30} /><FieldError error={errors.phone?.message} /></label>
      <Feedback message={mutation.error?.message} error />
      <footer className="form-actions"><button className="button secondary" type="button" onClick={onClose} disabled={mutation.isPending}>Cancel</button>
        <button className="button primary" disabled={mutation.isPending}>{mutation.isPending ? 'Saving…' : 'Save borrower'}</button></footer>
    </form>
  </Modal>;
}
