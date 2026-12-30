export interface WorkerPayment {
  id: string;
  workerId: string;
  siteId?: string | null;
  amount: number;
  date: string;
  month: string;
  paymentMode?: string | null;
  paymentType?: string | null;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}
