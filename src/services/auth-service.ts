import { apiFetch } from "@/lib/api-client";
import type { User } from "@/types";

export interface LoginResponse {
  token: string;
  accessToken?: string;
  refreshToken?: string;
  expiresIn: number;
  user: User;
}

export interface RefreshResponse {
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
}

export interface MeResponse {
  user: User;
}

export interface ChangePasswordResponse {
  message: string;
  user: User;
}

export interface LogoutResponse {
  message: string;
}

export const authService = {
  login(email: string, password: string) {
    return apiFetch<LoginResponse>("/api/v1/auth/login", {
      method: "POST",
      token: null,
      skipAuthRefresh: true,
      body: {
        email: email.trim().toLowerCase(),
        password,
      },
    });
  },

  refresh(refreshToken: string) {
    return apiFetch<RefreshResponse>("/api/v1/auth/refresh", {
      method: "POST",
      token: null,
      skipAuthRefresh: true,
      body: { refreshToken },
    });
  },

  me(token?: string) {
    return apiFetch<MeResponse>("/api/v1/auth/me", {
      method: "GET",
      token,
    });
  },

  changePassword(currentPassword: string, newPassword: string) {
    return apiFetch<ChangePasswordResponse>("/api/v1/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword },
    });
  },

  logout(refreshToken?: string | null) {
    return apiFetch<LogoutResponse>("/api/v1/auth/logout", {
      method: "POST",
      skipAuthRefresh: true,
      body: refreshToken ? { refreshToken } : undefined,
    });
  },
};
