
import { apiRequest } from "@/lib/api";
import type {
  AuthResponse,
  MeResponse,
  User,
} from "@/types/auth";

const TOKEN_KEY = "notifypro_token";
const USER_KEY = "notifypro_user";

// Save login session in the browser
export function saveSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  window.dispatchEvent(new Event("auth-user-updated"));
}

// Get stored token
export function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem(TOKEN_KEY);
}

// Get stored user
export function getStoredUser(): User | null {
  if (typeof window === "undefined") {
    return null;
  }

  const user = localStorage.getItem(USER_KEY);

  if (!user) {
    return null;
  }

  try {
    return JSON.parse(user) as User;
  } catch {
    return null;
  }
}

// Clear login session
export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  window.dispatchEvent(new Event("auth-user-updated"));
}

// Register customer
export async function registerUser(data: {
  name: string;
  email: string;
  password: string;
  companyName?: string;
}) {
  return apiRequest<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Login customer
export async function loginUser(data: {
  email: string;
  password: string;
}) {
  return apiRequest<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// Get current logged-in user
export async function getCurrentUser(token: string) {
  return apiRequest<MeResponse>("/api/auth/me", {
    method: "GET",
    token,
  });
}


// Logout
export function logoutUser() {
  clearSession();
}

// Login with Google
export async function loginWithGoogle(credential: string) {
  return apiRequest<AuthResponse>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
}
