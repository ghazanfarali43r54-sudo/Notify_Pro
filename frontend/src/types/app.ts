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
  monthlyQuota?: number;
  requestsPerMinute?: number;
  quotaWarningThreshold?: number;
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

export interface ApiUsageSummary {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
}

export interface ApiUsageDailyStat {
  _id: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
}

export interface ApiUsageRequest {
  _id: string;
  source: "private_api" | "public_sdk";
  method: string;
  endpoint: string;
  statusCode: number;
  responseTimeMs: number;
  createdAt: string;
}

export interface ApplicationQuota {
  period: string;
  limit: number;
  used: number;
  remaining: number;
  percentage: number;
  warningThreshold: number;
  requestsPerMinute: number;
  resetAt: string;
}
export interface ApiUsageResponse {
  success: boolean;
  data: {
    application: {
      id: string;
      name: string;
      quota: ApplicationQuota;
    };
    range: {
      from: string;
      to: string;
    };
    summary: ApiUsageSummary;
    dailyStats: ApiUsageDailyStat[];
    requests: ApiUsageRequest[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}
