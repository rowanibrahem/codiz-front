import type { AttendanceStatus } from "@/types";

export interface SessionListItem {
  id: string;
  cohortId: string;
  cohort?: {
    id?: string;
    name: string;
    nameAr: string;
  };
  title: string;
  titleAr: string;
  date: string;
  recordingUrl?: string | null;
  materialsUrl?: string | null;
  attendanceCount: number;
  presentOrLateCount: number;
  isLogged: boolean;
}

export interface SessionsListResponse {
  summary: {
    total: number;
    logged: number;
    upcoming: number;
    avgRate: number;
  };
  sessions: SessionListItem[];
}

export interface SessionAttendanceEntry {
  status: AttendanceStatus;
  feedback?: string | null;
  rating?: number | null;
}

export interface SessionRosterRow {
  student: {
    id: string;
    name: string;
    nameAr: string;
    email: string;
    avatarInitials: string;
  };
  attendance: SessionAttendanceEntry | null;
}

export interface SessionDetailResponse {
  session: {
    id: string;
    cohortId: string;
    cohort?: {
      id?: string;
      name: string;
      nameAr: string;
    };
    title: string;
    titleAr: string;
    date: string;
    recordingUrl?: string | null;
    materialsUrl?: string | null;
  };
  roster: SessionRosterRow[];
}

export interface StudentSessionItem {
  id: string;
  title: string;
  titleAr: string;
  date: string;
  recordingUrl?: string | null;
  materialsUrl?: string | null;
  myAttendance: SessionAttendanceEntry | null;
}

export interface StudentMySessionsResponse {
  cohort?: {
    id: string;
    name: string;
    nameAr: string;
  } | null;
  mentor?: {
    id: string;
    name: string;
    nameAr: string;
  } | null;
  summary: {
    rate: number;
    present: number;
    late: number;
    excused: number;
    absent: number;
    logged: number;
  };
  sessions: StudentSessionItem[];
}
