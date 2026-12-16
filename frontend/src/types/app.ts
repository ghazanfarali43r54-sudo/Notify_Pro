export type ApplicationStatus = "active" | "suspended";
export type Platform = "web" | "android" | "ios";

export interface Application {
  id: string;
  appId: string;
  name: string;
  websiteUrl: string;
  platforms: Platform[];
  status: ApplicationStatus;
  createdAt: string;
  apiKey?: string;
}

export interface ApplicationsResponse {
  success: boolean;
  count: number;
  apps: Application[];
}

export interface ApplicationResponse {
  success: boolean;
  message?: string;
  app: Application;
}
export interface RegenerateApiKeyResponse {
  success: boolean;
  message: string;
  apiKey: string;
  app: {
    id: string;
    name: string;
    apiKeyPrefix: string;
  };
}
export interface ApplicationStatusResponse {
  success: boolean;
  message: string;
  app: Application;
}

export interface DeleteApplicationResponse {
  success: boolean;
  message: string;
  deletedApp: {
    id: string;
    name: string;
  };
}
