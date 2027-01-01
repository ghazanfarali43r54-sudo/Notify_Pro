
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  ChevronDown,
  Menu,
  LogOut,
  User,
} from "lucide-react";

import { getStoredUser, logoutUser } from "@/lib/auth";
import type { User as AuthUser } from "@/types/auth";

export default function DashboardHeader() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const router = useRouter();

  useEffect(() => {
  const syncUser = () => {
    setUser(getStoredUser());
  };

  syncUser();

  window.addEventListener("auth-user-updated", syncUser);
  window.addEventListener("storage", syncUser);

  return () => {
    window.removeEventListener("auth-user-updated", syncUser);
    window.removeEventListener("storage", syncUser);
  };
}, []);

  const getInitials = (name?: string) => {
    if (!name) return "U";

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
  };

const handleLogout = () => {
  setIsDropdownOpen(false);
  logoutUser();
  router.replace("/login");
};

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
          <input type="text" placeholder="Search anything..." />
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

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className="header-profile"
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-expanded={isDropdownOpen}
            aria-haspopup="true"
            aria-label="Open account menu"
            style={{
              border: "none",
              background: "transparent",
              cursor: "pointer",
              font: "inherit",
              textAlign: "left",
            }}
          >
            <div className="profile-avatar">
              {getInitials(user?.name)}
            </div>

            <div className="profile-info">
              <strong>{user?.name || "Account Owner"}</strong>
              <span>{user?.email || "Administrator"}</span>
            </div>

            <ChevronDown
              size={17}
              style={{
                transform: isDropdownOpen ? "rotate(180deg)" : "rotate(0)",
                transition: "transform 0.2s ease",
              }}
            />
          </button>

          {isDropdownOpen && (
            <div
              role="menu"
              style={{
                position: "absolute",
                top: "calc(100% + 12px)",
                right: 0,
                width: "220px",
                padding: "8px",
                background: "var(--card, #ffffff)",
                border: "1px solid var(--border, #e5e7eb)",
                borderRadius: "12px",
                boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                zIndex: 100,
              }}
            >
              <div
                style={{
                  padding: "10px 12px",
                  borderBottom: "1px solid var(--border, #e5e7eb)",
                  marginBottom: "6px",
                  overflow: "hidden",
                }}
              >
                <strong
                  style={{
                    display: "block",
                    fontSize: "14px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {user?.name || "Account Owner"}
                </strong>

                <span
                  style={{
                    display: "block",
                    fontSize: "12px",
                    opacity: 0.65,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {user?.email || ""}
                </span>
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => setIsDropdownOpen(false)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  width: "100%",
                  padding: "10px 12px",
                  border: "none",
                  background: "transparent",
                  borderRadius: "8px",
                  cursor: "pointer",
                  font: "inherit",
                  textAlign: "left",
                }}
              >
                <User size={17} />
                Account
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  width: "100%",
                  padding: "10px 12px",
                  border: "none",
                  background: "transparent",
                  borderRadius: "8px",
                  cursor: "pointer",
                  color: "#dc2626",
                  font: "inherit",
                  textAlign: "left",
                }}
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
