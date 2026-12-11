import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth";

import type {
  SubscriberResponse,
  SubscribersResponse,
} from "@/types/subscriber";

function requireToken(): string {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return token;
}

// Get all subscribers belonging to one application
export async function getSubscribers(appId: string) {
  return apiRequest<SubscribersResponse>(
    `/api/subscribers/${appId}`,
    {
      method: "GET",
      token: requireToken(),
    }
  );
}

// Update subscriber details
export async function updateSubscriber(
  appId: string,
  subscriberId: string,
  data: {
    name: string;
    email: string;
    tags: Record<string, string>;
  }
) {
  return apiRequest<SubscriberResponse>(
    `/api/subscribers/${appId}/${subscriberId}`,
    {
      method: "PATCH",
      token: requireToken(),
      body: JSON.stringify(data),
    }
  );
}