
export type CampaignChannel = "web_push" | "email" | "sms";

export type AudienceType = "all" | "tags" | "selected";

export type CampaignStatus =
  | "draft"
  | "scheduled"
  | "queued"
  | "processing"
  | "completed"
  | "failed"
  | "cancelled";

export interface CampaignAudience {
  type: AudienceType;
  tags?: Record<string, string>;
  subscriberIds?: string[];
}


export interface CampaignStatistics {
  targeted: number;
  sent: number;
  delivered: number;
  failed: number;
  clicked: number;
  opened: number;
  retrying: number;
  retried: number;
  pending?: number;
  processing?: number;
}

export interface Campaign {
  _id: string;
  app: string;
  createdBy?: string;
  name: string;
  title?: string;
  message: string;
  imageUrl?: string;
  clickUrl?: string;
  channels: CampaignChannel[];
  audience: CampaignAudience;
  status: CampaignStatus;
  scheduledAt?: string | null;
  timezone?: string;
  startedAt?: string | null;
  completedAt?: string | null;
  statistics?: CampaignStatistics;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignPayload {
  name: string;
  title?: string;
  message: string;
  imageUrl?: string;
  clickUrl?: string;
  channels: CampaignChannel[];
  audience: CampaignAudience;
}

export interface CampaignsResponse {
  success: boolean;
  count: number;
  campaigns: Campaign[];
}

export interface CampaignResponse {
  success: boolean;
  message?: string;
  campaign: Campaign;
}

export interface CampaignActionResponse {
  success: boolean;
  message: string;
  campaign?: Campaign;
}
export interface CampaignAnalytics {
  campaign: {
    id: string;
    name: string;
    status: CampaignStatus;
    startedAt?: string | null;
    completedAt?: string | null;
  };
  statistics: {
    targeted: number;
    sent: number;
    delivered: number;
    failed: number;
    pending: number;
    processing: number;
    retrying: number;
    retried: number;
    remaining: number;
  };
}

export interface CampaignDeliveryRecord {
  _id: string;
  device?: {
    deviceId?: string;
    platform?: string;
    browser?: string;
    status?: string;
    lastSeenAt?: string | null;
  } | null;
  subscriber?: {
    name?: string;
    email?: string;
    externalId?: string;
  } | null;
  status: "pending" | "processing" | "retrying" | "sent" | "failed";
  attempts: number;
  maxAttempts: number;
  nextAttemptAt?: string | null;
  lastAttemptAt?: string | null;
  sentAt?: string | null;
  lastError?: string;
  providerStatusCode?: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignAnalyticsResponse {
  success: boolean;
  data: CampaignAnalytics;
}

export interface CampaignDeliveriesResponse {
  success: boolean;
  data: {
    deliveries: CampaignDeliveryRecord[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNextPage: boolean;
      hasPreviousPage: boolean;
    };
  };
}