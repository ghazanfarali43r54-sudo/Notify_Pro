
export type PlanKey = "free" | "starter" | "pro";

export type SubscriptionStatus =
  | "active"
  | "cancelled"
  | "past_due"
  | "expired"
  | "pending";

export interface SubscriptionPlan {
  key: PlanKey;
  name: string;
  monthlyRequests: number;
  requestsPerMinute: number;
  maxApplications: number;
  warningThreshold: number;
  analytics: "basic" | "advanced";
}

export interface SubscriptionData {
  subscription: {
    plan: PlanKey;
    name: string;
    status: SubscriptionStatus;
    startedAt: string | null;
    renewalDate: string | null;
  };

  limits: {
    monthlyRequests: number;
    requestsPerMinute: number;
    maxApplications: number;
    warningThreshold: number;
    analytics: "basic" | "advanced";
  };

  usage: {
    period: string;
    used: number;
    remaining: number;
    percentage: number;
    warning: boolean;
    resetAt: string;
  };

  applications: {
    current: number;
    limit: number;
    remaining: number;
  };

  availablePlans: SubscriptionPlan[];
}

export interface SubscriptionResponse {
  success: boolean;
  data: SubscriptionData;
}

export interface CheckoutResponse {
  success?: boolean;
  data?: {
    paymentId?: string;
    reference?: string;
    plan?: PlanKey;
    amountMinor?: number;
    currency?: string;
    checkoutUrl?: string;
    status?: string;
  };
  checkoutUrl?: string;
}
