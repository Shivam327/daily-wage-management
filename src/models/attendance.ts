import type { AttendanceStatus } from "./types";

export interface Attendance {
  id: string;
  workerId: string;
  siteId: string;
  date: string;
  status: AttendanceStatus;
  createdAt: string;
  updatedAt: string;
}
