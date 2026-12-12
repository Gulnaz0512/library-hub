export type Book = {
  id: string; accessionCode: string; title: string; author: string; publicationYear: number;
  isbn: string | null; category: string | null; description: string | null; availability: 'available' | 'borrowed';
};

export type Borrower = {
  id: string; memberCode: string; fullName: string; email: string | null; phone: string | null;
};

export type Loan = {
  id: string; bookId: string; borrowerId: string; borrowedAt: string; dueDate: string; returnedAt: string | null;
  accessionCode: string; title: string; memberCode: string; fullName: string; status: 'active' | 'overdue' | 'returned';
};

export type Dashboard = {
  totalCopies: number; availableCopies: number; activeLoans: number; overdueLoans: number; borrowerCount: number;
};
