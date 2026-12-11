export interface Subscriber {
  _id: string;
  app: string;
  externalId?: string;
  name?: string;
  email?: string;
  status: "active" | "unsubscribed";
  consent: {
    granted: boolean;
    grantedAt?: string;
    source?: string;
  };
  tags: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface SubscribersResponse {
  success: boolean;
  count: number;
  subscribers: Subscriber[];
}

export interface SubscriberResponse {
  success: boolean;
  message: string;
  subscriber: Subscriber;
}