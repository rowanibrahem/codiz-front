export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
  "http://localhost:4000";

export function resolveAssetUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }
  const normalized = url.startsWith("/") ? url : `/${url}`;
  return `${API_BASE_URL}${normalized}`;
}

export const AUTH_TOKEN_STORAGE_KEY = "codiz_auth_token";

export interface BackendErrorBody {
  success?: false;
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[] | string>;
  };
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: Record<string, string[] | string>;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: Record<string, string[] | string>;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  token?: string | null;
  body?: unknown;
}

export async function apiFetch<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { token, headers, body, ...rest } = options;
  const authToken = token !== undefined ? token : getStoredToken();
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...rest,
      headers: {
        ...(!isFormData ? { "Content-Type": "application/json" } : {}),
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...headers,
      },
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Unable to reach the server.",
    });
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const errBody = payload as BackendErrorBody | null;
    throw new ApiError({
      status: response.status,
      code: errBody?.error?.code ?? "INTERNAL_SERVER_ERROR",
      message:
        errBody?.error?.message ??
        `Request failed with status ${response.status}`,
      details: errBody?.error?.details,
    });
  }

  return payload as T;
}

/**
 * Translates backend error codes & Zod field details into clear bilingual messages.
 */
export function formatApiError(error: unknown, locale: "en" | "ar"): string {
  if (error instanceof ApiError) {
    if (error.code === "NETWORK_ERROR") {
      return locale === "ar"
        ? `تعذر الاتصال بالسيرفر (${API_BASE_URL}). تأكد إن الباك إند شغال.`
        : `Cannot connect to the server (${API_BASE_URL}). Please make sure the backend is running.`;
    }

    if (error.code === "INVALID_CREDENTIALS") {
      return locale === "ar"
        ? "البريد الإلكتروني أو كلمة المرور غير صحيحة."
        : "Invalid email or password.";
    }

    if (error.code === "INVALID_CURRENT_PASSWORD") {
      return locale === "ar"
        ? "كلمة المرور الحالية غير صحيحة."
        : "Current password is incorrect.";
    }

    if (error.code === "PASSWORD_UNCHANGED") {
      return locale === "ar"
        ? "كلمة المرور الجديدة لازم تكون مختلفة عن الحالية."
        : "New password must be different from your current password.";
    }

    if (
      error.code === "TOKEN_EXPIRED" ||
      error.code === "INVALID_TOKEN" ||
      error.code === "UNAUTHORIZED"
    ) {
      return locale === "ar"
        ? "انتهت جلستك. برجاء تسجيل الدخول مرة أخرى."
        : "Your session has expired. Please sign in again.";
    }

    if (error.code === "FORBIDDEN") {
      return locale === "ar"
        ? "ليس لديك صلاحية لتنفيذ هذا الإجراء."
        : "You do not have permission to perform this action.";
    }

    if (error.code === "EMAIL_ALREADY_EXISTS") {
      return locale === "ar"
        ? "هذا البريد الإلكتروني مسجل بالفعل لحساب آخر."
        : "This email address is already registered.";
    }

    if (error.code === "TRACK_CODE_EXISTS") {
      return locale === "ar"
        ? "كود التراك مستخدم بالفعل. اختر كوداً آخر."
        : "This track code already exists. Please choose another.";
    }

    if (error.code === "INVALID_MENTOR") {
      return locale === "ar"
        ? "المستخدم المختار ليس مينتور."
        : "The selected user is not a mentor.";
    }

    if (error.code === "COHORT_HAS_ENROLLMENTS" || error.code === "COHORT_HAS_DEPENDENCIES") {
      return locale === "ar"
        ? "لا يمكن حذف الدفعة لوجود طلبة أو بيانات مرتبطة بها."
        : "Cannot delete this cohort because it has enrolled students or linked records.";
    }

    if (error.code === "MENTOR_HAS_ACTIVE_COHORTS" || error.code === "MENTOR_HAS_DEPENDENCIES") {
      return locale === "ar"
        ? "لا يمكن حذف المينتور لارتباطه بدفعات نشطة أو طلبة حالياً."
        : "Cannot delete this mentor while assigned to active cohorts or linked records.";
    }

    if (
      error.code === "TRACK_NOT_FOUND" ||
      error.code === "COHORT_NOT_FOUND" ||
      error.code === "MENTOR_NOT_FOUND" ||
      error.code === "ENROLLMENT_NOT_FOUND" ||
      error.code === "PAYMENT_NOT_FOUND" ||
      error.code === "PAYOUT_NOT_FOUND" ||
      error.code === "EXPENSE_NOT_FOUND" ||
      error.code === "SESSION_NOT_FOUND" ||
      error.code === "TASK_NOT_FOUND" ||
      error.code === "ANNOUNCEMENT_NOT_FOUND"
    ) {
      return locale === "ar"
        ? "السجل المطلوب غير موجود أو تم حذفه."
        : "The requested record was not found.";
    }

    if (error.code === "STUDENT_NOT_IN_COHORT") {
      return locale === "ar"
        ? "أحد الطلبة المحددين غير مسجل في هذه الدفعة."
        : "One or more students are not enrolled in this cohort.";
    }

    if (error.code === "DISCOUNT_EXCEEDS_BASE_PRICE") {
      return locale === "ar"
        ? "قيمة الخصم لا يمكن أن تتجاوز سعر الكورس الأساسي."
        : "Discount amount cannot exceed the base course fee.";
    }

    if (error.code === "INVALID_FILE_TYPE") {
      return locale === "ar"
        ? "نوع الملف غير مدعوم. الأنواع المسموحة: PNG, JPG, WEBP, PDF."
        : "Unsupported file type. Allowed formats: PNG, JPG, WEBP, PDF.";
    }

    if (error.code === "FILE_TOO_LARGE") {
      return locale === "ar"
        ? "حجم الملف أكبر من الحد المسموح (5 ميجابايت)."
        : "File size exceeds the 5 MB limit.";
    }

    if (error.code === "UPLOAD_ERROR" || error.code === "STORAGE_CONFIG_ERROR") {
      return locale === "ar"
        ? "تعذر رفع ملف الإيصال حالياً. حاول مرة أخرى."
        : "Failed to upload receipt file. Please try again.";
    }

    if (error.code === "VALIDATION_ERROR" && error.details) {
      const firstDetail = Object.values(error.details)
        .flatMap((v) => (Array.isArray(v) ? v : [v]))
        .find(Boolean);
      if (firstDetail) {
        return firstDetail;
      }
      return locale === "ar"
        ? "برجاء التأكد من صحة البيانات المدخلة."
        : "Please check the entered fields.";
    }

    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return locale === "ar"
    ? "حدث خطأ غير متوقع. حاول مرة أخرى."
    : "An unexpected error occurred. Please try again.";
}
