import type { AttendanceStatus } from "./types";

export interface Attendance {
  id: string;
  workerId: string;
  siteId: string;
  date: string;
  status: AttendanceStatus;
  /** Daily wage frozen at save time; optional on input (old backups). */
  wage?: number | null;
  createdAt: string;
  updatedAt: string;
}
