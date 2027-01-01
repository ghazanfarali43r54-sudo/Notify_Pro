
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth";

import type {
  SettingsResponse,
  ProfileUpdateResponse,
  PreferencesUpdateResponse,
  PasswordUpdateResponse,
} from "@/types/settings";

function requireToken(): string {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return token;
}

interface BackendSettingsUser {
  _id: string;
  name: string;
  email: string;
  companyName?: string;
  emailVerified?: boolean;
  preferences?: {
    notifications?: {
      emailNotifications?: boolean;
      campaignUpdates?: boolean;
      productUpdates?: boolean;
    };
    timezone?: string;
    dateFormat?: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
  };
}

interface BackendResponse {
  success: boolean;
  message?: string;
  user?: BackendSettingsUser;
}

function mapSettings(user: BackendSettingsUser): SettingsResponse["settings"] {
  return {
    profile: {
      id: String(user._id),
      name: user.name,
      email: user.email,
      companyName: user.companyName ?? "",
      emailVerified: user.emailVerified ?? false,
    },
    preferences: {
      notifications: {
        emailNotifications:
          user.preferences?.notifications?.emailNotifications ?? true,
        campaignUpdates:
          user.preferences?.notifications?.campaignUpdates ?? true,
        productUpdates:
          user.preferences?.notifications?.productUpdates ?? false,
      },
      timezone: user.preferences?.timezone ?? "Asia/Karachi",
      dateFormat: user.preferences?.dateFormat ?? "DD/MM/YYYY",
    },
  };
}

export async function getSettings(): Promise<SettingsResponse> {
  const response = await apiRequest<BackendResponse>("/api/settings", {
    method: "GET",
    token: requireToken(),
  });

  if (!response.user) {
    throw new Error("Invalid settings response from server.");
  }

  return {
    success: response.success,
    settings: mapSettings(response.user),
  };
}

export async function updateProfile(data: {
  name: string;
  email: string;
  companyName: string;
}): Promise<ProfileUpdateResponse> {
  const response = await apiRequest<BackendResponse>(
    "/api/settings/profile",
    {
      method: "PATCH",
      token: requireToken(),
      body: JSON.stringify(data),
    }
  );

  if (!response.user) {
    throw new Error("Invalid profile response from server.");
  }

  return {
    success: response.success,
    message: response.message ?? "Profile updated successfully",
    profile: mapSettings(response.user).profile,
  };
}

export async function updatePreferences(data: {
  notifications?: {
    emailNotifications?: boolean;
    campaignUpdates?: boolean;
    productUpdates?: boolean;
  };
  timezone?: string;
  dateFormat?: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
}): Promise<PreferencesUpdateResponse> {
  const response = await apiRequest<BackendResponse>(
    "/api/settings/preferences",
    {
      method: "PATCH",
      token: requireToken(),
      body: JSON.stringify(data),
    }
  );

  if (!response.user) {
    throw new Error("Invalid preferences response from server.");
  }

  return {
    success: response.success,
    message: response.message ?? "Preferences updated successfully",
    preferences: mapSettings(response.user).preferences,
  };
}

export async function changePassword(data: {
  currentPassword: string;
  newPassword: string;
}): Promise<PasswordUpdateResponse> {
  return apiRequest<PasswordUpdateResponse>("/api/settings/password", {
    method: "PATCH",
    token: requireToken(),
    body: JSON.stringify(data),
  });
}
