"use client";

import { useEffect, useState } from "react";
import {
  User,
  Bell,
  ShieldCheck,
  Settings2,
  Save,
  Lock,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import {
  getSettings,
  updateProfile,
  updatePreferences,
  changePassword,
} from "@/services/settingsService";

import { saveSession, getToken } from "@/lib/auth";

import type {
  SettingsProfile,
  SettingsPreferences,
} from "@/types/settings";

type Tab = "profile" | "notifications" | "preferences" | "security";

const timezoneOptions = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Singapore",
  "Australia/Sydney",
  "UTC",
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [profile, setProfile] = useState<SettingsProfile | null>(null);
  const [preferences, setPreferences] =
    useState<SettingsPreferences | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function loadSettings() {
      try {
        const response = await getSettings();

        if (ignore) return;

        setProfile(response.settings.profile);
        setPreferences(response.settings.preferences);
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load settings."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    }

    void loadSettings();

    return () => {
      ignore = true;
    };
  }, []);

  function clearFeedback() {
    setMessage("");
    setError("");
  }

  async function handleProfileSave() {
    if (!profile) return;

    clearFeedback();
    setSaving(true);

    try {
      const response = await updateProfile({
        name: profile.name,
        email: profile.email,
        companyName: profile.companyName,
      });

      setProfile(response.profile);

      const token = getToken();

      if (token) {
        saveSession(token, {
          id: String(response.profile.id),
          name: response.profile.name,
          email: response.profile.email,
          companyName: response.profile.companyName,
        });
      }

      setMessage(response.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Profile update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePreferencesSave() {
    if (!preferences) return;

    clearFeedback();
    setSaving(true);

    try {
      const response = await updatePreferences(preferences);
      setPreferences(response.preferences);
      setMessage(response.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Preferences update failed."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange() {
    clearFeedback();

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("Please complete all password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSaving(true);

    try {
      const response = await changePassword({
        currentPassword,
        newPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage(response.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password update failed.");
    } finally {
      setSaving(false);
    }
  }

  const tabs = [
    { id: "profile" as const, label: "Profile", icon: User },
    { id: "notifications" as const, label: "Notifications", icon: Bell },
    { id: "preferences" as const, label: "Preferences", icon: Settings2 },
    { id: "security" as const, label: "Security", icon: ShieldCheck },
  ];

  const inputStyle = {
    width: "100%",
    padding: "12px 14px",
    border: "1px solid var(--border-color, #e5e7eb)",
    borderRadius: "9px",
    background: "var(--card, #ffffff)",
    color: "inherit",
    font: "inherit",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    fontSize: "13px",
    fontWeight: 600,
    marginBottom: "8px",
  };

  const saveButtonStyle = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "11px 18px",
    border: "none",
    borderRadius: "9px",
    background: "var(--primary, #4f46e5)",
    color: "#ffffff",
    fontWeight: 600,
    cursor: saving ? "not-allowed" : "pointer",
    opacity: saving ? 0.65 : 1,
  };

  if (loading) {
    return (
      <div className="panel" style={{ padding: 35, textAlign: "center" }}>
        <RefreshCw size={23} className="animate-spin" />
        <p style={{ marginTop: 12 }}>Loading settings...</p>
      </div>
    );
  }

  if (!profile || !preferences) {
    return (
      <div className="panel" style={{ padding: 25 }}>
        <p style={{ color: "#dc2626" }}>
          {error || "Settings could not be loaded."}
        </p>
      </div>
    );
  }

  return (
    <div className="overview-page">
      <section className="welcome-section">
        <div>
          <p className="eyebrow">WORKSPACE CONFIGURATION</p>
          <h1>Settings</h1>
          <p className="welcome-description">
            Manage your profile, security and workspace preferences.
          </p>
        </div>
      </section>

      {(message || error) && (
        <div
          role="status"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "13px 16px",
            marginBottom: 18,
            borderRadius: 10,
            background: message ? "#f0fdf4" : "#fef2f2",
            color: message ? "#15803d" : "#b91c1c",
          }}
        >
          {message ? <CheckCircle2 size={19} /> : <AlertCircle size={19} />}
          {message || error}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "220px minmax(0, 1fr)",
          gap: 20,
          alignItems: "start",
        }}
        className="settings-layout"
      >
        <nav
          className="panel"
          aria-label="Settings sections"
          style={{ padding: 10 }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  clearFeedback();
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 11,
                  width: "100%",
                  padding: "13px 12px",
                  marginBottom: 3,
                  border: "none",
                  borderRadius: 9,
                  background: active ? "#eef2ff" : "transparent",
                  color: active ? "#4338ca" : "inherit",
                  fontWeight: active ? 650 : 500,
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <Icon size={18} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <section className="panel" style={{ padding: 25, minWidth: 0 }}>
          {activeTab === "profile" && (
            <>
              <div style={{ marginBottom: 25 }}>
                <h2>Profile Information</h2>
                <p style={{ opacity: 0.65, fontSize: 13, marginTop: 6 }}>
                  Update your personal and company information.
                </p>
              </div>

              <div className="settings-form-grid">
                <div>
                  <label style={labelStyle} htmlFor="settings-name">
                    Full name
                  </label>
                  <input
                    id="settings-name"
                    style={inputStyle}
                    value={profile.name}
                    onChange={(e) =>
                      setProfile({ ...profile, name: e.target.value })
                    }
                    maxLength={100}
                  />
                </div>

                <div>
                  <label style={labelStyle} htmlFor="settings-email">
                    Email address
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    style={inputStyle}
                    value={profile.email}
                    onChange={(e) =>
                      setProfile({ ...profile, email: e.target.value })
                    }
                  />
                </div>

                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={labelStyle} htmlFor="settings-company">
                    Company name
                  </label>
                  <input
                    id="settings-company"
                    style={inputStyle}
                    value={profile.companyName}
                    onChange={(e) =>
                      setProfile({ ...profile, companyName: e.target.value })
                    }
                    maxLength={150}
                    placeholder="Your company name"
                  />
                </div>
              </div>

              {profile.emailVerified === false && (
                <p style={{ fontSize: 12, color: "#b45309", marginTop: 15 }}>
                  Your email address is not verified.
                </p>
              )}

              <div style={{ marginTop: 25 }}>
                <button
                  type="button"
                  style={saveButtonStyle}
                  disabled={saving}
                  onClick={handleProfileSave}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </>
          )}

          {activeTab === "notifications" && (
            <>
              <div style={{ marginBottom: 25 }}>
                <h2>Notification Settings</h2>
                <p style={{ opacity: 0.65, fontSize: 13, marginTop: 6 }}>
                  Choose which account updates you want to receive.
                </p>
              </div>

              {(
                [
                  {
                    key: "emailNotifications",
                    title: "Email Notifications",
                    description: "Receive important account notifications by email.",
                  },
                  {
                    key: "campaignUpdates",
                    title: "Campaign Updates",
                    description: "Receive updates about your notification campaigns.",
                  },
                  {
                    key: "productUpdates",
                    title: "Product Updates",
                    description: "Hear about new features and product improvements.",
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 15,
                    padding: "17px 0",
                    borderBottom: "1px solid var(--border-color, #e5e7eb)",
                    cursor: "pointer",
                  }}
                >
                  <span>
                    <strong style={{ display: "block", fontSize: 14 }}>
                      {item.title}
                    </strong>
                    <small style={{ display: "block", opacity: 0.65, marginTop: 5 }}>
                      {item.description}
                    </small>
                  </span>

                  <input
                    type="checkbox"
                    checked={preferences.notifications[item.key]}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        notifications: {
                          ...preferences.notifications,
                          [item.key]: e.target.checked,
                        },
                      })
                    }
                    style={{ width: 19, height: 19, accentColor: "#4f46e5" }}
                  />
                </label>
              ))}

              <div style={{ marginTop: 25 }}>
                <button
                  type="button"
                  style={saveButtonStyle}
                  disabled={saving}
                  onClick={handlePreferencesSave}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Notifications"}
                </button>
              </div>
            </>
          )}

          {activeTab === "preferences" && (
            <>
              <div style={{ marginBottom: 25 }}>
                <h2>Workspace Preferences</h2>
                <p style={{ opacity: 0.65, fontSize: 13, marginTop: 6 }}>
                  Configure regional settings for your account.
                </p>
              </div>

              <div className="settings-form-grid">
                <div>
                  <label style={labelStyle} htmlFor="settings-timezone">
                    Timezone
                  </label>
                  <select
                    id="settings-timezone"
                    style={inputStyle}
                    value={preferences.timezone}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        timezone: e.target.value,
                      })
                    }
                  >
                    {!timezoneOptions.includes(preferences.timezone) && (
                      <option value={preferences.timezone}>
                        {preferences.timezone}
                      </option>
                    )}
                    {timezoneOptions.map((timezone) => (
                      <option key={timezone} value={timezone}>
                        {timezone}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={labelStyle} htmlFor="settings-date-format">
                    Date format
                  </label>
                  <select
                    id="settings-date-format"
                    style={inputStyle}
                    value={preferences.dateFormat}
                    onChange={(e) =>
                      setPreferences({
                        ...preferences,
                        dateFormat: e.target.value as SettingsPreferences["dateFormat"],
                      })
                    }
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
              </div>

              <div style={{ marginTop: 25 }}>
                <button
                  type="button"
                  style={saveButtonStyle}
                  disabled={saving}
                  onClick={handlePreferencesSave}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save Preferences"}
                </button>
              </div>
            </>
          )}

          {activeTab === "security" && (
            <>
              <div style={{ marginBottom: 25 }}>
                <h2>Security Settings</h2>
                <p style={{ opacity: 0.65, fontSize: 13, marginTop: 6 }}>
                  Change your account password securely.
                </p>
              </div>

              <div style={{ display: "grid", gap: 19, maxWidth: 500 }}>
                <div>
                  <label style={labelStyle} htmlFor="current-password">
                    Current password
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    style={inputStyle}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>

                <div>
                  <label style={labelStyle} htmlFor="new-password">
                    New password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    style={inputStyle}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div>
                  <label style={labelStyle} htmlFor="confirm-password">
                    Confirm new password
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    style={inputStyle}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  marginTop: 20,
                  fontSize: 12,
                  opacity: 0.7,
                }}
              >
                <Lock size={16} />
                Your new password must contain at least 8 characters.
              </div>

              <div style={{ marginTop: 25 }}>
                <button
                  type="button"
                  style={saveButtonStyle}
                  disabled={saving}
                  onClick={handlePasswordChange}
                >
                  <ShieldCheck size={17} />
                  {saving ? "Updating..." : "Update Password"}
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}