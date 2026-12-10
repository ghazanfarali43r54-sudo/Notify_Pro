export type Platform = "web" | "android" | "ios";

export interface Application {
  id: string;
  appId: string;
  name: string;
  websiteUrl: string;
  platforms: Platform[];
  status: string;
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