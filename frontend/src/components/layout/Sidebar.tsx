
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  AppWindow,
  Users,
  Smartphone,
  Send,
  Settings,
  Bell,
  HelpCircle,
  ChevronLeft,
} from "lucide-react";

const mainNavigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Applications",
    href: "/applications",
    icon: AppWindow,
  },
  {
    name: "Subscribers",
    href: "/subscribers",
    icon: Users,
  },
  {
    name: "Devices",
    href: "/devices",
    icon: Smartphone,
  },
  {
    name: "Campaigns",
    href: "/campaigns",
    icon: Send,
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Bell size={23} />
        </div>

        <div>
          <h1>Notify Pro</h1>
          <p>Notification Platform</p>
        </div>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          {mainNavigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={`sidebar-link ${
                  active ? "active" : ""
                }`}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">PREFERENCES</p>

        <nav className="sidebar-nav">
          <Link href="/settings" className="sidebar-link">
            <Settings size={19} />
            <span>Settings</span>
          </Link>

          <Link href="/help" className="sidebar-link">
            <HelpCircle size={19} />
            <span>Help & Support</span>
          </Link>
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="upgrade-card">
          <div className="upgrade-icon">
            <Bell size={20} />
          </div>

          <h3>Upgrade your plan</h3>
          <p>
            Unlock more features and grow your audience.
          </p>

          <button type="button">
            Explore plans
          </button>
        </div>

        <div className="sidebar-footer">
          <span>Notify Pro © 2026</span>
          <ChevronLeft size={17} />
        </div>
      </div>
    </aside>
  );
}
