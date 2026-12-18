import { apiFetch } from "@/lib/api-client";
import type { User } from "@/types";

export interface LoginResponse {
  token: string;
  expiresIn: number;
  user: User;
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
      body: {
        email: email.trim().toLowerCase(),
        password,
      },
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

  logout() {
    return apiFetch<LogoutResponse>("/api/v1/auth/logout", {
      method: "POST",
    });
  },
};
