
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
