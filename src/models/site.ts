import type { SiteStatus } from "./types";

export interface Site {
  id: string;
  name: string;
  description?: string | null;
  clientName: string;
  clientPhone?: string | null;
  address?: string | null;
  siteTypeId: string;
  status: SiteStatus;
  startDate?: string | null;
  endDate?: string | null;
  contractAmount?: number | null;
  createdAt: string;
  updatedAt: string;
}
