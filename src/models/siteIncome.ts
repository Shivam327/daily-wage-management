export interface SiteIncome {
  id: string;
  siteId: string;
  amount: number;
  date: string;
  month: string;
  paymentMode?: string | null;
  paymentType?: string | null;
  description?: string | null;
  billId?: string | null;
  createdAt: string;
  updatedAt: string;
}
