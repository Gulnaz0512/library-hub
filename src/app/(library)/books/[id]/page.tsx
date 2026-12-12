import { notFound } from 'next/navigation';
import { z } from 'zod';
import { BookDetail } from '@/features/books/screens';
export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <BookDetail id={id} />;
}
