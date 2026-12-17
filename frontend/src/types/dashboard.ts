
export interface DashboardOverview {
  applications: {
    total: number;
    active: number;
    suspended: number;
  };

  subscribers: {
    total: number;
    active: number;
    unsubscribed: number;
  };

  devices: {
    total: number;
    active: number;
    inactive: number;
  };

  campaigns: {
    total: number;
    draft: number;
    scheduled: number;
    queued: number;
    processing: number;
    completed: number;
    failed: number;
    cancelled: number;

    targeted: number;
    pendingDeliveries: number;
    processingDeliveries: number;
    retrying: number;
    sent: number;
    delivered: number;
    failedDeliveries: number;
    retried: number;

    clicked: number;
    opened: number;
  };

  recentCampaigns: RecentCampaign[];

  last7Days: {
    date: string;
    campaigns: number;
    sent: number;
  }[];
}

export interface RecentCampaign {
  _id: string;
  name: string;
  title: string;
  status: string;
  channels: string[];

  statistics: {
    targeted: number;
    sent: number;
    delivered: number;
    failed: number;
    clicked: number;
    opened: number;
  };

  scheduledAt?: string | null;
  createdAt: string;
  completedAt?: string | null;

  app?: {
    _id: string;
    name: string;
  };
}

export interface DashboardResponse {
  success: boolean;
  data: DashboardOverview;
}
