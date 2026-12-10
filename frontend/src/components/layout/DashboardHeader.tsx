
import {
  Search,
  Bell,
  ChevronDown,
  Menu,
} from "lucide-react";

export default function DashboardHeader() {
  return (
    <header className="dashboard-header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu"
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <h2>Overview</h2>
          <p>Welcome back! Here&apos;s what&apos;s happening today.</p>
        </div>
      </div>

      <div className="header-right">
        <div className="header-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search anything..."
          />
          <kbd>⌘ K</kbd>
        </div>

        <button
          type="button"
          className="notification-button"
          aria-label="Notifications"
        >
          <Bell size={20} />
          <span className="notification-dot" />
        </button>

        <div className="header-profile">
          <div className="profile-avatar">GA</div>

          <div className="profile-info">
            <strong>Account Owner</strong>
            <span>Administrator</span>
          </div>

          <ChevronDown size={17} />
        </div>
      </div>
    </header>
  );
}
