
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type {
  CheckoutResponse,
  PlanKey,
  SubscriptionResponse,
} from "@/types/subscription";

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

export async function createRecurringCheckout(
  planKey: PlanKey
): Promise<string> {
  if (!["starter", "pro"].includes(planKey)) {
    throw new Error("Please select a valid paid plan.");
  }

  const response = await apiRequest<CheckoutResponse>(
    "/api/subscription/checkout/recurring",
    {
      method: "POST",
      token: requireToken(),
      body: JSON.stringify({ planKey }),
    }
  );

  const checkoutUrl =
    response.data?.checkoutUrl || response.checkoutUrl;

  if (!checkoutUrl) {
    throw new Error("Safepay checkout URL was not returned by the server.");
  }

  return checkoutUrl;
}
