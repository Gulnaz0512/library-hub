import 'server-only';
import { dataClient } from '@/lib/supabase/data';
import type { Database } from '@/lib/database.types';
import { requiredRow } from '@/lib/api/repository';

export async function dashboard() {
  const row = requiredRow<Database['public']['Functions']['dashboard_counts']['Returns'][number]>(await dataClient().rpc('dashboard_counts').single());
  return {
    totalCopies: row.total_copies, availableCopies: row.available_copies, activeLoans: row.active_loans,
    overdueLoans: row.overdue_loans, borrowerCount: row.borrower_count,
  };
}
