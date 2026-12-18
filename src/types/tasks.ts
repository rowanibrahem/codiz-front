import type { Role, TaskPriority, TaskStatus } from "@/types";

export type ReviewDecision = "approved" | "changes_requested";

export interface ApiTaskAssignee {
  id: string;
  name: string;
  nameAr: string;
  avatarInitials: string;
}

export interface ApiTaskComment {
  id: string;
  taskId: string;
  authorId: string;
  authorName: string;
  authorNameAr: string;
  authorRole: Role;
  body: string;
  isReviewDecision: ReviewDecision | null;
  createdAt: string;
}

export interface ApiTaskItem {
  id: string;
  code: string;
  cohortId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  labels: string[];
  createdBy: string;
  dueDate: string;
  submissionUrl: string | null;
  needsChanges: boolean;
  assigneeIds: string[];
  assignees: ApiTaskAssignee[];
  commentsCount: number;
  comments: ApiTaskComment[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiAnnouncement {
  id: string;
  cohortId: string | null;
  cohort: {
    id: string;
    name: string;
    nameAr: string;
  } | null;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorNameAr: string;
  authorRole: Role;
  createdAt: string;
}
