import { Catalog } from '@/features/books/screens';
export default async function BooksPage({ searchParams }: { searchParams: Promise<{ add?: string }> }) {
  return <Catalog add={(await searchParams).add === '1'} />;
}
