import { apiFetch } from "@/lib/api-client";
import type { AttendanceStatus } from "@/types";
import type {
  SessionDetailResponse,
  SessionListItem,
  SessionsListResponse,
  StudentMySessionsResponse,
} from "@/types/sessions";

function buildQuery(params: Record<string, string | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && v !== "all") sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const sessionsService = {
  list(filters?: { cohortId?: string; search?: string }) {
    const qs = buildQuery({
      cohortId: filters?.cohortId,
      search: filters?.search?.trim(),
    });
    return apiFetch<SessionsListResponse>(`/api/v1/sessions${qs}`);
  },

  getMySessions() {
    return apiFetch<StudentMySessionsResponse>("/api/v1/sessions/my-sessions");
  },

  getDetail(id: string) {
    return apiFetch<SessionDetailResponse>(`/api/v1/sessions/${id}`);
  },

  async create(payload: {
    cohortId: string;
    title: string;
    titleAr?: string;
    date: string;
    recordingUrl?: string | null;
    materialsUrl?: string | null;
  }): Promise<SessionListItem> {
    const data = await apiFetch<SessionListItem | { session: SessionListItem }>(
      "/api/v1/sessions",
      {
        method: "POST",
        body: payload,
      }
    );
    return "session" in data ? data.session : data;
  },

  update(
    id: string,
    payload: Partial<{
      title: string;
      titleAr: string;
      date: string;
      recordingUrl: string | null;
      materialsUrl: string | null;
    }>
  ) {
    return apiFetch<unknown>(`/api/v1/sessions/${id}`, {
      method: "PATCH",
      body: payload,
    });
  },

  saveAttendance(
    id: string,
    records: Array<{
      studentId: string;
      status: AttendanceStatus;
      feedback?: string | null;
      rating?: number | null;
    }>
  ) {
    return apiFetch<unknown>(`/api/v1/sessions/${id}/attendance`, {
      method: "PUT",
      body: { records },
    });
  },

  remove(id: string) {
    return apiFetch<{ message?: string; id?: string }>(`/api/v1/sessions/${id}`, {
      method: "DELETE",
    });
  },
};
