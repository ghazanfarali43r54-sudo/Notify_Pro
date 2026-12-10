export const instant = false;
import {
  Users,
  Smartphone,
  Send,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  MoreHorizontal,
  Plus,
  Bell,
} from "lucide-react";

const stats = [
  {
    title: "Total Subscribers",
    value: "12,480",
    change: "+12.8%",
    positive: true,
    description: "Compared to last month",
    icon: Users,
    color: "blue",
  },
  {
    title: "Active Devices",
    value: "8,642",
    change: "+8.2%",
    positive: true,
    description: "Compared to last month",
    icon: Smartphone,
    color: "purple",
  },
  {
    title: "Campaigns Sent",
    value: "248",
    change: "+18.4%",
    positive: true,
    description: "Compared to last month",
    icon: Send,
    color: "orange",
  },
  {
    title: "Engagement Rate",
    value: "64.8%",
    change: "-2.4%",
    positive: false,
    description: "Compared to last month",
    icon: TrendingUp,
    color: "green",
  },
];

const campaigns = [
  {
    name: "Welcome Notification",
    audience: "All subscribers",
    date: "Dec 10, 2026",
    status: "Completed",
    sent: "4,250",
  },
  {
    name: "Winter Sale Campaign",
    audience: "Premium customers",
    date: "Dec 09, 2026",
    status: "Scheduled",
    sent: "2,800",
  },
  {
    name: "Product Update",
    audience: "Active users",
    date: "Dec 08, 2026",
    status: "Completed",
    sent: "1,640",
  },
  {
    name: "New Feature Announcement",
    audience: "All subscribers",
    date: "Dec 07, 2026",
    status: "Draft",
    sent: "—",
  },
];

export default function DashboardPage() {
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

        <button className="primary-button">
          <Plus size={18} />
          Create Campaign
        </button>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const ChangeIcon = stat.positive
            ? ArrowUpRight
            : ArrowDownRight;

          return (
            <div className="stat-card" key={stat.title}>
              <div className="stat-card-top">
                <div className={`stat-icon ${stat.color}`}>
                  <Icon size={21} />
                </div>

                <button
                  className="icon-button"
                  aria-label="More options"
                >
                  <MoreHorizontal size={21} />
                </button>
              </div>

              <p className="stat-title">{stat.title}</p>

              <h2>{stat.value}</h2>

              <div className="stat-footer">
                <span
                  className={
                    stat.positive ? "positive-change" : "negative-change"
                  }
                >
                  <ChangeIcon size={15} />
                  {stat.change}
                </span>

                <span>{stat.description}</span>
              </div>
            </div>
          );
        })}
      </section>

      <section className="dashboard-grid">
        <div className="panel performance-panel">
          <div className="panel-header">
            <div>
              <h2>Campaign Performance</h2>
              <p>Your notification activity overview</p>
            </div>

            <select defaultValue="7days" aria-label="Performance period">
              <option value="7days">Last 7 days</option>
              <option value="30days">Last 30 days</option>
              <option value="90days">Last 90 days</option>
            </select>
          </div>

          <div className="performance-summary">
            <div>
              <span>Total notifications</span>
              <h3>24,680</h3>
            </div>

            <span className="positive-change">
              <ArrowUpRight size={15} />
              14.6%
            </span>
          </div>

          <div className="chart-placeholder">
            <div className="chart-y-labels">
              <span>5k</span>
              <span>4k</span>
              <span>3k</span>
              <span>2k</span>
              <span>1k</span>
              <span>0</span>
            </div>

            <div className="chart-area">
              {[45, 65, 50, 80, 58, 90, 72].map(
                (height, index) => (
                  <div className="chart-column" key={index}>
                    <div
                      className="chart-bar"
                      style={{ height: `${height}%` }}
                    />
                    <span>
                      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index]}
                    </span>
                  </div>
                )
              )}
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
            <button className="quick-action">
              <span className="quick-action-icon blue">
                <Plus size={20} />
              </span>
              <span>
                <strong>Create Campaign</strong>
                <small>Send a notification campaign</small>
              </span>
              <ArrowUpRight size={17} />
            </button>

            <button className="quick-action">
              <span className="quick-action-icon purple">
                <Users size={20} />
              </span>
              <span>
                <strong>View Subscribers</strong>
                <small>Manage your audience</small>
              </span>
              <ArrowUpRight size={17} />
            </button>

            <button className="quick-action">
              <span className="quick-action-icon orange">
                <Smartphone size={20} />
              </span>
              <span>
                <strong>Manage Devices</strong>
                <small>View connected devices</small>
              </span>
              <ArrowUpRight size={17} />
            </button>

            <button className="quick-action">
              <span className="quick-action-icon green">
                <Bell size={20} />
              </span>
              <span>
                <strong>Applications</strong>
                <small>Manage your applications</small>
              </span>
              <ArrowUpRight size={17} />
            </button>
          </div>
        </div>
      </section>

      <section className="panel campaigns-panel">
        <div className="panel-header">
          <div>
            <h2>Recent Campaigns</h2>
            <p>Track your latest notification campaigns</p>
          </div>

          <button className="text-button">
            View all campaigns
            <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="table-wrapper">
          <table className="campaign-table">
            <thead>
              <tr>
                <th>CAMPAIGN NAME</th>
                <th>AUDIENCE</th>
                <th>DATE</th>
                <th>STATUS</th>
                <th>NOTIFICATIONS SENT</th>
                <th></th>
              </tr>
            </thead>

            <tbody>
              {campaigns.map((campaign) => (
                <tr key={campaign.name}>
                  <td>
                    <strong>{campaign.name}</strong>
                  </td>
                  <td>{campaign.audience}</td>
                  <td>{campaign.date}</td>
                  <td>
                    <span
                      className={`status-badge ${campaign.status.toLowerCase()}`}
                    >
                      {campaign.status}
                    </span>
                  </td>
                  <td>{campaign.sent}</td>
                  <td>
                    <button
                      className="icon-button"
                      aria-label={`Options for ${campaign.name}`}
                    >
                      <MoreHorizontal size={20} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
