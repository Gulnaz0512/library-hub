import { Loans } from '@/features/loans/screen';
export default async function LoansPage({ searchParams }: { searchParams: Promise<{ lend?: string }> }) {
  return <Loans lend={(await searchParams).lend === '1'} />;
}
