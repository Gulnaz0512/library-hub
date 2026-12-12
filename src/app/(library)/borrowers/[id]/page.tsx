import { notFound } from 'next/navigation';
import { z } from 'zod';
import { BorrowerDetail } from '@/features/borrowers/screens';
export default async function BorrowerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <BorrowerDetail id={id} />;
}
