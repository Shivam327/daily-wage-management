export interface SiteExpense {
  id: string;
  siteId: string;
  amount: number;
  date: string;
  month: string;
  category?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}
