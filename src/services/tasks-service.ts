import { apiFetch } from "@/lib/api-client";
import type { TaskPriority, TaskStatus } from "@/types";
import type {
  ApiAnnouncement,
  ApiTaskComment,
  ApiTaskItem,
  ReviewDecision,
} from "@/types/tasks";

function buildQuery(params: Record<string, string | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && v !== "all") sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const tasksService = {
  async list(filters?: {
    cohortId?: string;
    status?: string;
    search?: string;
    myTasksOnly?: boolean;
  }): Promise<ApiTaskItem[]> {
    const qs = buildQuery({
      cohortId: filters?.cohortId,
      status: filters?.status,
      search: filters?.search?.trim(),
      myTasksOnly: filters?.myTasksOnly ? "true" : undefined,
    });
    const data = await apiFetch<{ tasks: ApiTaskItem[] }>(`/api/v1/tasks${qs}`);
    return data.tasks;
  },

  async getDetail(id: string): Promise<ApiTaskItem> {
    const data = await apiFetch<{ task: ApiTaskItem }>(`/api/v1/tasks/${id}`);
    return data.task;
  },

  async create(payload: {
    cohortId: string;
    title: string;
    description?: string;
    status?: TaskStatus;
    priority?: TaskPriority;
    labels?: string[];
    assigneeIds?: string[];
    dueDate: string;
  }): Promise<ApiTaskItem> {
    const data = await apiFetch<{ task: ApiTaskItem }>("/api/v1/tasks", {
      method: "POST",
      body: payload,
    });
    return data.task;
  },

  async update(
    id: string,
    payload: Partial<{
      title: string;
      description: string;
      priority: TaskPriority;
      dueDate: string;
      labels: string[];
      assigneeIds: string[];
    }>
  ): Promise<ApiTaskItem> {
    const data = await apiFetch<{ task: ApiTaskItem }>(`/api/v1/tasks/${id}`, {
      method: "PATCH",
      body: payload,
    });
    return data.task;
  },

  async move(id: string, status: TaskStatus): Promise<ApiTaskItem> {
    const data = await apiFetch<{ task: ApiTaskItem }>(
      `/api/v1/tasks/${id}/move`,
      {
        method: "PATCH",
        body: { status },
      }
    );
    return data.task;
  },

  async updateSubmission(
    id: string,
    payload: { submissionUrl: string | null; submitForReview?: boolean }
  ): Promise<ApiTaskItem> {
    const data = await apiFetch<{ task: ApiTaskItem }>(
      `/api/v1/tasks/${id}/submission`,
      {
        method: "PATCH",
        body: payload,
      }
    );
    return data.task;
  },

  async review(
    id: string,
    payload: { decision: ReviewDecision; note?: string }
  ): Promise<{ task: ApiTaskItem; comment: ApiTaskComment }> {
    return apiFetch<{ task: ApiTaskItem; comment: ApiTaskComment }>(
      `/api/v1/tasks/${id}/review`,
      {
        method: "POST",
        body: payload,
      }
    );
  },

  async addComment(id: string, body: string): Promise<ApiTaskComment> {
    const data = await apiFetch<{ comment: ApiTaskComment }>(
      `/api/v1/tasks/${id}/comments`,
      {
        method: "POST",
        body: { body },
      }
    );
    return data.comment;
  },

  remove(id: string) {
    return apiFetch<{ message: string; id: string }>(`/api/v1/tasks/${id}`, {
      method: "DELETE",
    });
  },
};

export const announcementsService = {
  async list(cohortId?: string): Promise<ApiAnnouncement[]> {
    const qs = buildQuery({ cohortId });
    const data = await apiFetch<{ announcements: ApiAnnouncement[] }>(
      `/api/v1/announcements${qs}`
    );
    return data.announcements;
  },

  async create(payload: {
    cohortId: string | null;
    title: string;
    body: string;
  }): Promise<ApiAnnouncement> {
    const data = await apiFetch<{ announcement: ApiAnnouncement }>(
      "/api/v1/announcements",
      {
        method: "POST",
        body: payload,
      }
    );
    return data.announcement;
  },

  remove(id: string) {
    return apiFetch<{ message: string; id: string }>(
      `/api/v1/announcements/${id}`,
      {
        method: "DELETE",
      }
    );
  },
};
