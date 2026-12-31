
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Smartphone,
  Send,
  CheckCircle,
  ArrowUpRight,
  MoreHorizontal,
  Plus,
  Bell,
  RefreshCw,
  Clock,
  RotateCcw,
  AlertCircle,
  Activity,
  Target,
} from "lucide-react";

import { getDashboardOverview } from "@/services/dashboardService";
import { ApiError } from "@/lib/api";
import type {
  DashboardOverview,
  RecentCampaign,
} from "@/types/dashboard";

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-US").format(value);

const formatDate = (value?: string | null) => {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

const formatStatus = (status: string) =>
  status.charAt(0).toUpperCase() + status.slice(1);

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Initial dashboard loading and manual retry
  useEffect(() => {
    let ignore = false;

    async function loadDashboard() {
      const maxAttempts = 4;

      try {
        for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
          try {
            const response = await getDashboardOverview();

            if (ignore) return;

            setDashboard(response.data);
            setError("");
            return;
          } catch (err) {
            if (ignore) return;

            const isTemporaryFailure =
              !(err instanceof ApiError) ||
              err.status >= 500 ||
              [408, 429].includes(err.status);

            if (!isTemporaryFailure || attempt === maxAttempts - 1) {
              setError(
                err instanceof Error
                  ? err.message
                  : "Unable to load dashboard data."
              );
              return;
            }

            // The backend may still be starting when the frontend first loads.
            await new Promise((resolve) =>
              window.setTimeout(resolve, 750 * 2 ** attempt)
            );
          }
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    void loadDashboard();

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  // Always poll dashboard, even when the delivery queue is empty
  useEffect(() => {
    let ignore = false;
    let isFetching = false;

    async function refreshDashboard() {
      if (ignore || isFetching) return;

      // Avoid unnecessary API calls in background tabs
      if (document.visibilityState !== "visible") return;

      isFetching = true;

      try {
        const response = await getDashboardOverview();

        if (!ignore) {
          setDashboard(response.data);
          setError("");
        }
      } catch {
        // Keep the last successfully loaded dashboard data
      } finally {
        isFetching = false;
      }
    }

    // Refresh every 5 seconds
    const interval = window.setInterval(() => {
      void refreshDashboard();
    }, 5000);

    // Refresh immediately when the user returns to this tab
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshDashboard();
      }
    };

    // Also refresh when the browser window receives focus
    const handleWindowFocus = () => {
      void refreshDashboard();
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      ignore = true;
      window.clearInterval(interval);

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      window.removeEventListener("focus", handleWindowFocus);
    };
  }, []);

  function retryLoading() {
    setError("");
    setLoading(true);
    setReloadKey((key) => key + 1);
  }

  const stats = dashboard
    ? [
        {
          title: "Total Subscribers",
          value: formatNumber(dashboard.subscribers.total),
          description: `${formatNumber(dashboard.subscribers.active)} active subscribers`,
          icon: Users,
          color: "blue",
        },
        {
          title: "Active Devices",
          value: formatNumber(dashboard.devices.active),
          description: `${formatNumber(dashboard.devices.total)} total devices`,
          icon: Smartphone,
          color: "purple",
        },
        {
          title: "Notifications Sent",
          value: formatNumber(dashboard.campaigns.sent),
          description: "Accepted by push service",
          icon: Send,
          color: "orange",
        },
        {
          title: "Completed Campaigns",
          value: formatNumber(dashboard.campaigns.completed),
          description: `${formatNumber(dashboard.campaigns.total)} total campaigns`,
          icon: CheckCircle,
          color: "green",
        },
      ]
    : [];

  const chartMax = Math.max(
    1,
    ...(dashboard?.last7Days.map((day) => day.sent) || [])
  );

  const last7DaysSent =
    dashboard?.last7Days.reduce((total, day) => total + day.sent, 0) || 0;

  const deliveryMetrics = dashboard
    ? [
        {
          title: "Targeted",
          value: dashboard.campaigns.targeted,
          icon: Target,
          description: "Total delivery records",
        },
        {
          title: "Pending",
          value: dashboard.campaigns.pendingDeliveries,
          icon: Clock,
          description: "Waiting to be sent",
        },
        {
          title: "Processing",
          value: dashboard.campaigns.processingDeliveries,
          icon: Activity,
          description: "Currently processing",
        },
        {
          title: "Retrying",
          value: dashboard.campaigns.retrying,
          icon: RotateCcw,
          description: "Waiting for another attempt",
        },
        {
          title: "Sent",
          value: dashboard.campaigns.sent,
          icon: Send,
          description: "Accepted by push service",
        },
        {
          title: "Failed",
          value: dashboard.campaigns.failedDeliveries,
          icon: AlertCircle,
          description: "Unsuccessful deliveries",
        },
        {
          title: "Retried",
          value: dashboard.campaigns.retried,
          icon: RotateCcw,
          description: "Multiple attempts made",
        },
      ]
    : [];

  return (
    <div className="overview-page">
      <section className="welcome-section">
        <div>
          <p className="eyebrow">YOUR WORKSPACE</p>
          <h1>Dashboard Overview</h1>
          <p className="welcome-description">
            Monitor your notifications, subscribers and campaign performance.
          </p>
        </div>

        <Link href="/campaigns" className="primary-button">
          <Plus size={18} />
          Create Campaign
        </Link>
      </section>

      {loading && (
        <div className="panel" style={{ padding: "30px", textAlign: "center" }}>
          <RefreshCw size={22} className="animate-spin" />
          <p style={{ marginTop: "12px" }}>Loading dashboard data...</p>
        </div>
      )}

      {!loading && error && (
        <div className="panel" style={{ padding: "24px" }}>
          <p style={{ color: "#dc2626", marginBottom: "14px" }}>
            {error}
          </p>
          <button className="primary-button" onClick={retryLoading}>
            <RefreshCw size={17} />
            Retry
          </button>
        </div>
      )}

      {!loading && !error && dashboard && (
        <>
          {/* Main statistics */}
          <section className="stats-grid">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div className="stat-card" key={stat.title}>
                  <div className="stat-card-top">
                    <div className={`stat-icon ${stat.color}`}>
                      <Icon size={21} />
                    </div>

                    <span className="icon-button">
                      <MoreHorizontal size={21} />
                    </span>
                  </div>

                  <p className="stat-title">{stat.title}</p>

                  <h2>{stat.value}</h2>

                  <div className="stat-footer">
                    <span>{stat.description}</span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Delivery monitoring */}
          <section
            className="panel"
            style={{ padding: "24px", marginTop: "20px" }}
          >
            <div
              className="panel-header"
              style={{ marginBottom: "22px" }}
            >
              <div>
                <h2>Delivery Monitoring</h2>
                <p>
                  Live overview of your campaign delivery queue and retry activity.
                </p>
              </div>

              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#16a34a",
                }}
              >
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: "#16a34a",
                  }}
                />
                Live updates
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
                gap: "14px",
              }}
            >
              {deliveryMetrics.map((metric) => {
                const Icon = metric.icon;

                return (
                  <div
                    key={metric.title}
                    style={{
                      padding: "16px",
                      border: "1px solid var(--border-color, #e5e7eb)",
                      borderRadius: "12px",
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        marginBottom: "14px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "13px",
                          fontWeight: 500,
                          opacity: 0.75,
                        }}
                      >
                        {metric.title}
                      </span>

                      <Icon size={18} />
                    </div>

                    <h3
                      style={{
                        fontSize: "25px",
                        fontWeight: 700,
                        marginBottom: "5px",
                      }}
                    >
                      {formatNumber(metric.value)}
                    </h3>

                    <p style={{ fontSize: "11px", opacity: 0.65 }}>
                      {metric.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <p
              style={{
                fontSize: "12px",
                opacity: 0.7,
                marginTop: "18px",
              }}
            >
              Sent means accepted by the push service. It does not confirm
              that the notification was displayed on the user&apos;s device.
            </p>
          </section>

          {/* Campaign performance and quick actions */}
          <section className="dashboard-grid">
            <div className="panel performance-panel">
              <div className="panel-header">
                <div>
                  <h2>Campaign Performance</h2>
                  <p>Notifications sent during the last 7 days</p>
                </div>

                <span>Last 7 days</span>
              </div>

              <div className="performance-summary">
                <div>
                  <span>Notifications sent</span>
                  <h3>{formatNumber(last7DaysSent)}</h3>
                </div>
              </div>

              <div className="chart-placeholder">
                <div className="chart-y-labels">
                  <span>{formatNumber(Math.ceil(chartMax))}</span>
                  <span>{formatNumber(Math.ceil(chartMax * 0.75))}</span>
                  <span>{formatNumber(Math.ceil(chartMax * 0.5))}</span>
                  <span>{formatNumber(Math.ceil(chartMax * 0.25))}</span>
                  <span>0</span>
                </div>

                <div className="chart-area">
                  {dashboard.last7Days.map((day) => {
                    const height =
                      day.sent > 0
                        ? Math.max((day.sent / chartMax) * 100, 3)
                        : 0;

                    return (
                      <div className="chart-column" key={day.date}>
                        <div
                          className="chart-bar"
                          style={{ height: `${height}%` }}
                          title={`${formatNumber(day.sent)} notifications sent`}
                        />
                        <span>
                          {new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
                            "en-US",
                            { weekday: "short", timeZone: "UTC" }
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="panel quick-panel">
              <div className="panel-header">
                <div>
                  <h2>Quick Actions</h2>
                  <p>Manage your workspace</p>
                </div>
              </div>

              <div className="quick-actions">
                <Link href="/campaigns" className="quick-action">
                  <span className="quick-action-icon blue">
                    <Plus size={20} />
                  </span>
                  <span>
                    <strong>Create Campaign</strong>
                    <small>Send a notification campaign</small>
                  </span>
                  <ArrowUpRight size={17} />
                </Link>

                <Link href="/subscribers" className="quick-action">
                  <span className="quick-action-icon purple">
                    <Users size={20} />
                  </span>
                  <span>
                    <strong>View Subscribers</strong>
                    <small>Manage your audience</small>
                  </span>
                  <ArrowUpRight size={17} />
                </Link>

                <Link href="/devices" className="quick-action">
                  <span className="quick-action-icon orange">
                    <Smartphone size={20} />
                  </span>
                  <span>
                    <strong>Manage Devices</strong>
                    <small>View connected devices</small>
                  </span>
                  <ArrowUpRight size={17} />
                </Link>

                <Link href="/applications" className="quick-action">
                  <span className="quick-action-icon green">
                    <Bell size={20} />
                  </span>
                  <span>
                    <strong>Applications</strong>
                    <small>Manage your applications</small>
                  </span>
                  <ArrowUpRight size={17} />
                </Link>
              </div>
            </div>
          </section>

          {/* Recent campaigns */}
          <section className="panel campaigns-panel">
            <div className="panel-header">
              <div>
                <h2>Recent Campaigns</h2>
                <p>Track your latest notification campaigns</p>
              </div>

              <Link href="/campaigns" className="text-button">
                View all campaigns
                <ArrowUpRight size={16} />
              </Link>
            </div>

            <div className="table-wrapper">
              <table className="campaign-table">
                <thead>
                  <tr>
                    <th>CAMPAIGN NAME</th>
                    <th>APPLICATION</th>
                    <th>DATE</th>
                    <th>STATUS</th>
                    <th>NOTIFICATIONS SENT</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>
                  {dashboard.recentCampaigns.length > 0 ? (
                    dashboard.recentCampaigns.map(
                      (campaign: RecentCampaign) => (
                        <tr key={campaign._id}>
                          <td>
                            <strong>{campaign.name}</strong>
                          </td>
                          <td>{campaign.app?.name || "—"}</td>
                          <td>{formatDate(campaign.createdAt)}</td>
                          <td>
                            <span
                              className={`status-badge ${campaign.status.toLowerCase()}`}
                            >
                              {formatStatus(campaign.status)}
                            </span>
                          </td>
                          <td>
                            {formatNumber(campaign.statistics?.sent || 0)}
                          </td>
                          <td>
                            <Link
                              href="/campaigns"
                              className="icon-button"
                              aria-label={`View ${campaign.name}`}
                            >
                              <ArrowUpRight size={18} />
                            </Link>
                          </td>
                        </tr>
                      )
                    )
                  ) : (
                    <tr>
                      <td
                        colSpan={6}
                        style={{ textAlign: "center", padding: "30px" }}
                      >
                        No campaigns found. Create your first campaign to get
                        started.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Workspace summary */}
          <section
            className="panel"
            style={{ padding: "20px", marginTop: "20px" }}
          >
            <h2>Workspace Summary</h2>
            <p>
              Applications: {formatNumber(dashboard.applications.total)}
              {" · "}
              Active subscribers: {formatNumber(dashboard.subscribers.active)}
              {" · "}
              Scheduled campaigns: {formatNumber(dashboard.campaigns.scheduled)}
              {" · "}
              Queued campaigns: {formatNumber(dashboard.campaigns.queued)}
              {" · "}
              Failed campaigns: {formatNumber(dashboard.campaigns.failed)}
            </p>
          </section>
        </>
      )}
    </div>
  );
}
