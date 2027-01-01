export interface SettingsProfile {
  id: string;
  name: string;
  email: string;
  companyName: string;
  emailVerified: boolean;
}

export interface NotificationPreferences {
  emailNotifications: boolean;
  campaignUpdates: boolean;
  productUpdates: boolean;
}

export interface SettingsPreferences {
  notifications: NotificationPreferences;
  timezone: string;
  dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
}

export interface SettingsResponse {
  success: boolean;
  settings: {
    profile: SettingsProfile;
    preferences: SettingsPreferences;
  };
}

export interface ProfileUpdateResponse {
  success: boolean;
  message: string;
  profile: SettingsProfile;
}

export interface PreferencesUpdateResponse {
  success: boolean;
  message: string;
  preferences: SettingsPreferences;
}

export interface PasswordUpdateResponse {
  success: boolean;
  message: string;
}