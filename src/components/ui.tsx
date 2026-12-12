'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import type { PageResult } from '@/lib/api/browser';

export function PageTitle({ title, description, action, parent }: { title: string; description: string; action?: ReactNode; parent?: string }) {
  return <header className="page-title"><div>
    {parent && <Link className="back-link" href={'/' + parent.toLowerCase()}><ChevronLeft size={16} />{parent}</Link>}
    <h1>{title}</h1><p>{description}</p>
  </div>{action}</header>;
}

export function Feedback({ message, error = false }: { message?: string; error?: boolean }) {
  return message ? <p role={error ? 'alert' : 'status'} className={error ? 'message error' : 'message success'}>{message}</p> : null;
}

export function ListState({ pending, error, empty, emptyText, retry, children }: {
  pending: boolean; error: Error | null; empty: boolean; emptyText: string; retry: () => unknown; children: ReactNode;
}) {
  if (pending) return <div className="empty" role="status">Loading records…</div>;
  if (error) return <div className="empty" role="alert"><p>{error.message}</p><button className="button secondary" onClick={retry}>Try again</button></div>;
  if (empty) return <div className="empty">{emptyText}</div>;
  return children;
}

export function Pagination({ meta, change }: { meta: PageResult<unknown>['meta']; change: (page: number) => void }) {
  return <div className="pagination">
    <span>{meta.total} {meta.total === 1 ? 'record' : 'records'}{meta.totalPages > 0 && ' · Page ' + meta.page + ' of ' + meta.totalPages}</span>
    <div className="actions">
      <button type="button" className="icon-button" aria-label="Previous page" disabled={meta.page <= 1} onClick={() => change(meta.page - 1)}><ChevronLeft size={18} /></button>
      <button type="button" className="icon-button" aria-label="Next page" disabled={meta.page >= meta.totalPages} onClick={() => change(meta.page + 1)}><ChevronRight size={18} /></button>
    </div>
  </div>;
}

export function Badge({ value }: { value: string }) {
  return <span className={'badge badge-' + value}>{value}</span>;
}

export function Modal({ title, onClose, busy = false, children }: { title: string; onClose: () => void; busy?: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    const opener = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);
  return <dialog className="dialog" ref={dialog} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
    <div className="dialog-title"><h2 id={titleId}>{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose} disabled={busy}><X size={20} /></button></div>
    {children}
  </dialog>;
}

export function Confirm({ title, detail, label, busy, failure, onConfirm, onClose, danger = false }: {
  title: string; detail: string; label: string; busy: boolean; failure?: string; onConfirm: () => void; onClose: () => void; danger?: boolean;
}) {
  return <Modal title={title} onClose={onClose} busy={busy}>
    <p className="muted">{detail}</p><Feedback message={failure} error />
    <footer className="form-actions"><button className="button secondary" onClick={onClose} disabled={busy}>Cancel</button>
      <button className={'button ' + (danger ? 'danger' : 'primary')} disabled={busy} onClick={onConfirm}>{busy ? 'Working…' : label}</button></footer>
  </Modal>;
}

export function FieldError({ error }: { error?: string }) {
  return error ? <span className="field-error" role="alert">{error}</span> : null;
}

const instantFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Baku' });
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
export function formatInstant(value: string) { return instantFormat.format(new Date(value)); }
export function formatDate(value: string) { return dateFormat.format(new Date(value + 'T00:00:00Z')); }
