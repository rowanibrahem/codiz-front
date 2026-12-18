import { apiFetch } from "@/lib/api-client";
import type { Cohort, PaymentMethod, StudentStatus, Track } from "@/types";
import type {
  CohortWithStats,
  MentorWithStats,
  Student360Profile,
  StudentListItem,
} from "@/types/training";

function buildQuery(params: Record<string, string | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v && v !== "all") sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const tracksService = {
  async list(): Promise<Track[]> {
    const data = await apiFetch<{ tracks: Track[] }>("/api/v1/tracks");
    return data.tracks;
  },

  async create(payload: {
    name: string;
    nameAr: string;
    code: string;
  }): Promise<Track> {
    const data = await apiFetch<{ track: Track }>("/api/v1/tracks", {
      method: "POST",
      body: payload,
    });
    return data.track;
  },
};

export const cohortsService = {
  async list(filters?: {
    trackId?: string;
    status?: string;
    search?: string;
  }): Promise<CohortWithStats[]> {
    const qs = buildQuery({
      trackId: filters?.trackId,
      status: filters?.status,
      search: filters?.search?.trim(),
    });
    const data = await apiFetch<{ cohorts: CohortWithStats[] }>(
      `/api/v1/cohorts${qs}`
    );
    return data.cohorts;
  },

  async create(payload: {
    trackId: string;
    name: string;
    nameAr: string;
    mentorId: string;
    basePrice: number;
    startDate: string;
    endDate: string;
    status: Cohort["status"];
  }): Promise<CohortWithStats> {
    const data = await apiFetch<{ cohort: CohortWithStats }>("/api/v1/cohorts", {
      method: "POST",
      body: payload,
    });
    return data.cohort;
  },

  async update(
    id: string,
    payload: Partial<{
      trackId: string;
      name: string;
      nameAr: string;
      mentorId: string;
      basePrice: number;
      startDate: string;
      endDate: string;
      status: Cohort["status"];
    }>
  ): Promise<CohortWithStats> {
    const data = await apiFetch<{ cohort: CohortWithStats }>(
      `/api/v1/cohorts/${id}`,
      {
        method: "PATCH",
        body: payload,
      }
    );
    return data.cohort;
  },

  async remove(id: string): Promise<{ message: string; id: string }> {
    return apiFetch<{ message: string; id: string }>(`/api/v1/cohorts/${id}`, {
      method: "DELETE",
    });
  },
};

export const mentorsService = {
  async list(): Promise<MentorWithStats[]> {
    const data = await apiFetch<{ mentors: MentorWithStats[] }>("/api/v1/mentors");
    return data.mentors;
  },

  async create(payload: {
    name: string;
    nameAr: string;
    email: string;
    phone: string;
    specialty: string;
    specialtyAr: string;
    initialPassword: string;
  }): Promise<MentorWithStats> {
    const data = await apiFetch<{ mentor: MentorWithStats }>("/api/v1/mentors", {
      method: "POST",
      body: payload,
    });
    return data.mentor;
  },

  async update(
    id: string,
    payload: Partial<{
      name: string;
      nameAr: string;
      email: string;
      phone: string;
      specialty: string;
      specialtyAr: string;
    }>
  ): Promise<MentorWithStats> {
    const data = await apiFetch<{ mentor: MentorWithStats }>(
      `/api/v1/mentors/${id}`,
      {
        method: "PATCH",
        body: payload,
      }
    );
    return data.mentor;
  },

  async remove(id: string): Promise<{ message: string; id: string }> {
    return apiFetch<{ message: string; id: string }>(`/api/v1/mentors/${id}`, {
      method: "DELETE",
    });
  },
};

export const studentsService = {
  async list(filters?: {
    search?: string;
    cohortId?: string;
    mentorId?: string;
    status?: string;
  }): Promise<StudentListItem[]> {
    const qs = buildQuery({
      search: filters?.search?.trim(),
      cohortId: filters?.cohortId,
      mentorId: filters?.mentorId,
      status: filters?.status,
    });
    const data = await apiFetch<{ students: StudentListItem[] }>(
      `/api/v1/students${qs}`
    );
    return data.students;
  },

  async create(payload: {
    name: string;
    nameAr: string;
    email: string;
    phone: string;
    initialPassword: string;
    cohortId: string;
    mentorId: string;
    basePrice?: number;
    discountAmount?: number;
    discountReason?: string;
    nextDueDate?: string;
    initialPaymentAmount?: number;
    initialPaymentMethod?: PaymentMethod;
    initialPaymentReceiptUrl?: string;
    initialPaymentReceiptName?: string;
    initialPaymentNote?: string;
  }): Promise<StudentListItem> {
    return apiFetch<StudentListItem>("/api/v1/students", {
      method: "POST",
      body: payload,
    });
  },

  async getProfile(enrollmentId: string): Promise<Student360Profile> {
    return apiFetch<Student360Profile>(
      `/api/v1/students/${enrollmentId}/profile`
    );
  },

  async update(
    enrollmentId: string,
    payload: Partial<{
      name: string;
      nameAr: string;
      email: string;
      phone: string;
      mentorId: string;
      status: StudentStatus;
      basePrice: number;
      nextDueDate: string | null;
    }>
  ): Promise<StudentListItem> {
    return apiFetch<StudentListItem>(`/api/v1/students/${enrollmentId}`, {
      method: "PATCH",
      body: payload,
    });
  },

  async remove(enrollmentId: string): Promise<{ message: string; id: string }> {
    return apiFetch<{ message: string; id: string }>(
      `/api/v1/students/${enrollmentId}`,
      {
        method: "DELETE",
      }
    );
  },
};
