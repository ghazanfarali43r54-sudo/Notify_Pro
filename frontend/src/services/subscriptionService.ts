import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { SubscriptionResponse } from "@/types/subscription";

function requireToken(): string {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return token;
}

export async function getSubscription(): Promise<SubscriptionResponse> {
  return apiRequest<SubscriptionResponse>("/api/subscription", {
    method: "GET",
    token: requireToken(),
  });
}