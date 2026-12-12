export function businessDate(now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Baku', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export function addDays(date: string, days: number): string {
  const utc = new Date(date + 'T00:00:00Z');
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export function currentPublicationYear(): number {
  return Number(businessDate().slice(0, 4)) + 1;
}

export function loanStatus(returnedAt: string | null, dueDate: string, today = businessDate()) {
  if (returnedAt) return 'returned';
  return dueDate < today ? 'overdue' : 'active';
}
