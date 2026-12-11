
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type {
  Campaign,
  CampaignActionResponse,
  CampaignPayload,
  CampaignsResponse,
  CampaignResponse,
} from "@/types/campaign";

function requireToken(): string {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return token;
}

function normalizeCampaign(campaign: Campaign & { id?: string }) {
  return {
    ...campaign,
    _id: campaign._id || campaign.id || "",
  };
}

export async function getCampaigns(appId: string) {
  const result = await apiRequest<CampaignsResponse>(
    `/api/campaigns/${appId}`,
    {
      method: "GET",
      token: requireToken(),
    }
  );

  return {
    ...result,
    campaigns: result.campaigns.map(normalizeCampaign),
  };
}

export async function createCampaign(
  appId: string,
  data: CampaignPayload
) {
  return apiRequest<CampaignResponse>(`/api/campaigns/${appId}`, {
    method: "POST",
    token: requireToken(),
    body: JSON.stringify(data),
  });
}

export async function updateCampaign(
  appId: string,
  campaignId: string,
  data: CampaignPayload
) {
  return apiRequest<CampaignResponse>(
    `/api/campaigns/${appId}/${campaignId}`,
    {
      method: "PATCH",
      token: requireToken(),
      body: JSON.stringify(data),
    }
  );
}

export async function deleteCampaign(
  appId: string,
  campaignId: string
) {
  return apiRequest<CampaignActionResponse>(
    `/api/campaigns/${appId}/${campaignId}`,
    {
      method: "DELETE",
      token: requireToken(),
    }
  );
}

export async function scheduleCampaign(
  appId: string,
  campaignId: string,
  scheduledAt: string,
  timezone: string
) {
  return apiRequest<CampaignActionResponse>(
    `/api/campaigns/${appId}/${campaignId}/schedule`,
    {
      method: "PATCH",
      token: requireToken(),
      body: JSON.stringify({ scheduledAt, timezone }),
    }
  );
}

export async function cancelCampaignSchedule(
  appId: string,
  campaignId: string
) {
  return apiRequest<CampaignActionResponse>(
    `/api/campaigns/${appId}/${campaignId}/cancel-schedule`,
    {
      method: "PATCH",
      token: requireToken(),
    }
  );
}

export async function sendCampaign(
  appId: string,
  campaignId: string
) {
  return apiRequest<CampaignActionResponse>(
    `/api/campaigns/${appId}/${campaignId}/send`,
    {
      method: "POST",
      token: requireToken(),
    }
  );
}
