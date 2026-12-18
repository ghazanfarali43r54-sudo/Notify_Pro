
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Globe,
  Smartphone,
  Apple,
  Copy,
  Pencil,
  X,
  RefreshCw,
  KeyRound,
  Power,
  Trash2,
  Activity,
  ChartNoAxesCombined,
  CheckCircle2,
  AlertCircle,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Settings2,
} from "lucide-react";

import {
  createApplication,
  getApplications,
  updateApplication,
  regenerateApplicationApiKey,
  updateApplicationStatus,
  deleteApplication,
  getApplicationUsage,
  updateApplicationLimits,
} from "@/services/appService";

import type { Application, Platform, ApiUsageResponse } from "@/types/app";

type ApplicationWithLimits = Application & {
  monthlyQuota?: number;
  requestsPerMinute?: number;
  quotaWarningThreshold?: number;
};

type UsageData = ApiUsageResponse["data"] & {
  quota: {
    period: string;
    limit: number;
    used: number;
    remaining: number;
    percentage: number;
    warningThreshold: number;
    requestsPerMinute: number;
    resetAt: string;
  };
};

const platformOptions: {
  value: Platform;
  label: string;
  icon: typeof Globe;
}[] = [
  { value: "web", label: "Web", icon: Globe },
  { value: "android", label: "Android", icon: Smartphone },
  { value: "ios", label: "iOS", icon: Apple },
];

const emptyForm = {
  name: "",
  websiteUrl: "",
  platforms: ["web"] as Platform[],
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newApiKey, setNewApiKey] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [regenerateTarget, setRegenerateTarget] =
    useState<Application | null>(null);
  const [usageTarget, setUsageTarget] = useState<Application | null>(null);
  const [limitsTarget, setLimitsTarget] =
    useState<ApplicationWithLimits | null>(null);

  const [usageData, setUsageData] = useState<UsageData | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);
  const [usageError, setUsageError] = useState("");

  const [usageDays, setUsageDays] = useState("30");
  const [usagePage, setUsagePage] = useState(1);

  const [limitsSaving, setLimitsSaving] = useState(false);
  const [limitsForm, setLimitsForm] = useState({
    monthlyQuota: 10000,
    requestsPerMinute: 60,
  });

  const [pendingAction, setPendingAction] = useState<{
    type: "suspend" | "activate" | "delete";
    app: Application;
  } | null>(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!success) return;

    const timeoutId = window.setTimeout(() => setSuccess(""), 2500);
    return () => window.clearTimeout(timeoutId);
  }, [success]);

  const loadApplications = useCallback(async () => {
    try {
      const result = await getApplications();
      setApplications(result.apps);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load applications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshApplications = useCallback(async () => {
    setLoading(true);
    setError("");
    await loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    let cancelled = false;

    getApplications()
      .then((result) => {
        if (!cancelled) {
          setApplications(result.apps);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load applications."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  function togglePlatform(platform: Platform) {
    setForm((current) => {
      const exists = current.platforms.includes(platform);

      return {
        ...current,
        platforms: exists
          ? current.platforms.filter((item) => item !== platform)
          : [...current.platforms, platform],
      };
    });
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEditing(app: Application) {
    setEditingId(app.id);

    setForm({
      name: app.name,
      websiteUrl: app.websiteUrl,
      platforms: [...app.platforms],
    });

    setError("");
    setSuccess("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");
    setNewApiKey(null);

    if (form.platforms.length === 0) {
      setError("Please select at least one platform.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        websiteUrl: form.websiteUrl.trim(),
        platforms: form.platforms,
      };

      if (editingId) {
        await updateApplication(editingId, payload);
        setSuccess("Application updated successfully.");
      } else {
        const result = await createApplication(payload);

        if (result.app.apiKey) {
          setNewApiKey(result.app.apiKey);
        }

        setSuccess("Application created successfully.");
      }

      resetForm();
      await loadApplications();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRegenerateApiKey() {
    if (!regenerateTarget || regenerating) return;

    setError("");
    setSuccess("");
    setNewApiKey(null);
    setRegenerating(true);

    try {
      const result = await regenerateApplicationApiKey(regenerateTarget.id);

      setNewApiKey(result.apiKey);

      setSuccess(
        `API key regenerated successfully for ${regenerateTarget.name}.`
      );

      setRegenerateTarget(null);

      await loadApplications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to regenerate API key."
      );
    } finally {
      setRegenerating(false);
    }
  }

  async function handleToggleStatus(app: Application) {
    const nextStatus = app.status === "active" ? "suspended" : "active";

    if (statusUpdatingId || deletingId) return;

    setError("");
    setSuccess("");
    setStatusUpdatingId(app.id);

    try {
      const result = await updateApplicationStatus(app.id, nextStatus);

      setSuccess(result.message);
      setPendingAction(null);
      await loadApplications();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update application status."
      );
    } finally {
      setStatusUpdatingId(null);
    }
  }

  async function handleDeleteApplication(app: Application) {
    if (deletingId || statusUpdatingId) return;

    setError("");
    setSuccess("");
    setDeletingId(app.id);

    try {
      const result = await deleteApplication(app.id);

      if (editingId === app.id) {
        resetForm();
      }

      setSuccess(result.message);
      setPendingAction(null);

      if (usageTarget?.id === app.id) {
        setUsageTarget(null);
        setUsageData(null);
      }

      if (limitsTarget?.id === app.id) {
        setLimitsTarget(null);
      }

      await loadApplications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete application."
      );

      await loadApplications();
    } finally {
      setDeletingId(null);
    }
  }

  function confirmPendingAction() {
    if (!pendingAction) return;

    if (pendingAction.type === "delete") {
      void handleDeleteApplication(pendingAction.app);
      return;
    }

    void handleToggleStatus(pendingAction.app);
  }

  async function copyApiKey() {
    if (!newApiKey) return;

    try {
      await navigator.clipboard.writeText(newApiKey);
      setSuccess("API key copied to clipboard.");
    } catch {
      setError("Could not copy the API key. Please copy it manually.");
    }
  }

  function openLimits(app: Application) {
    const appWithLimits = app as ApplicationWithLimits;

    setLimitsTarget(appWithLimits);

    setLimitsForm({
      monthlyQuota: appWithLimits.monthlyQuota ?? 10000,
      requestsPerMinute: appWithLimits.requestsPerMinute ?? 60,
    });

    setError("");
    setSuccess("");
  }

  async function handleUpdateLimits(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!limitsTarget || limitsSaving) return;

    if (
      !Number.isInteger(limitsForm.monthlyQuota) ||
      limitsForm.monthlyQuota < 1 ||
      limitsForm.monthlyQuota > 10000000
    ) {
      setError("Monthly quota must be between 1 and 10,000,000.");
      return;
    }

    if (
      !Number.isInteger(limitsForm.requestsPerMinute) ||
      limitsForm.requestsPerMinute < 1 ||
      limitsForm.requestsPerMinute > 100000
    ) {
      setError("Requests per minute must be between 1 and 100,000.");
      return;
    }

    setLimitsSaving(true);
    setError("");
    setSuccess("");

    try {
      const result = await updateApplicationLimits(
        limitsTarget.id,
        limitsForm
      );

      setApplications((current) =>
        current.map((app) =>
          app.id === limitsTarget.id
            ? {
                ...app,
                monthlyQuota: result.app.monthlyQuota,
                requestsPerMinute: result.app.requestsPerMinute,
                quotaWarningThreshold: result.app.quotaWarningThreshold,
              }
            : app
        )
      );

      setSuccess("Application API limits updated successfully.");
      setLimitsTarget(null);

      if (usageTarget?.id === limitsTarget.id) {
        void loadUsage(usageTarget.id, usageDays, usagePage);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update API limits."
      );
    } finally {
      setLimitsSaving(false);
    }
  }

  function getLocalDateString(date: Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  async function loadUsage(appId: string, days: string, page: number) {
    setUsageLoading(true);
    setUsageError("");

    const to = new Date();
    const from = new Date();

    from.setDate(from.getDate() - (Number(days) - 1));

    try {
      const result = await getApplicationUsage(appId, {
        from: getLocalDateString(from),
        to: getLocalDateString(to),
        page,
        limit: 10,
      });

      setUsageData(result.data as UsageData);
    } catch (err) {
      setUsageError(
        err instanceof Error ? err.message : "Unable to load application usage."
      );
    } finally {
      setUsageLoading(false);
    }
  }

  function openUsage(app: Application) {
    setUsageTarget(app);
    setUsageData(null);
    setUsageError("");
    setUsageDays("30");
    setUsagePage(1);

    void loadUsage(app.id, "30", 1);
  }

  function changeUsageRange(days: string) {
    if (!usageTarget) return;

    setUsageDays(days);
    setUsagePage(1);

    void loadUsage(usageTarget.id, days, 1);
  }

  function changeUsagePage(page: number) {
    if (!usageTarget) return;

    setUsagePage(page);
    void loadUsage(usageTarget.id, usageDays, page);
  }

  function refreshUsage() {
    if (!usageTarget) return;

    void loadUsage(usageTarget.id, usageDays, usagePage);
  }

  const quota = usageData?.quota;
  const quotaPercentage = quota
    ? Math.max(0, quota.percentage)
    : 0;
  const warningThreshold = quota?.warningThreshold ?? 80;

  const quotaExceeded = quotaPercentage >= 100;
  const quotaWarning =
    quotaPercentage >= warningThreshold && !quotaExceeded;

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Applications</h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage the websites and applications connected to Notify Pro.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();
            setError("");
            setSuccess("");
            setNewApiKey(null);
          }}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          New application
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Newly generated API key */}
      {newApiKey && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5">
          <div className="flex items-center gap-2 font-semibold text-amber-900">
            <KeyRound size={19} />
            Your new API key
          </div>

          <p className="mt-2 text-sm text-amber-800">
            Copy and securely save this key now. It is only returned when the
            application is created or its API key is regenerated.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-lg border border-amber-200 bg-white p-3 text-sm text-gray-800">
              {newApiKey}
            </code>

            <button
              type="button"
              onClick={copyApiKey}
              className="flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-3 text-sm font-medium text-white hover:bg-amber-800"
            >
              <Copy size={16} />
              Copy
            </button>
          </div>

          <button
            type="button"
            onClick={() => setNewApiKey(null)}
            className="mt-3 text-sm text-amber-900 underline"
          >
            Close key display
          </button>
        </div>
      )}

      {/* Create / Edit form */}
      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {editingId ? "Edit application" : "Create application"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Enter your application details.
            </p>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              aria-label="Cancel editing"
            >
              <X size={19} />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="app-name"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Application name
            </label>

            <input
              id="app-name"
              type="text"
              required
              maxLength={100}
              value={form.name}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              placeholder="My Website"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="app-url"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Website URL
            </label>

            <input
              id="app-url"
              type="url"
              required
              value={form.websiteUrl}
              onChange={(event) =>
                setForm({ ...form, websiteUrl: event.target.value })
              }
              placeholder="https://example.com"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <p className="mb-3 text-sm font-medium text-gray-700">
              Select platforms
            </p>

            <div className="flex flex-wrap gap-3">
              {platformOptions.map((platform) => {
                const Icon = platform.icon;
                const selected = form.platforms.includes(platform.value);

                return (
                  <button
                    key={platform.value}
                    type="button"
                    onClick={() => togglePlatform(platform.value)}
                    aria-pressed={selected}
                    className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium ${
                      selected
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    <Icon size={18} />
                    {platform.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update application"
                  : "Create application"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Application list */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Your applications
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {applications.length} application
              {applications.length === 1 ? "" : "s"} registered
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refreshApplications()}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
            Loading applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
            <Globe className="mx-auto text-gray-400" size={35} />
            
            <h3 className="mt-3 font-semibold text-gray-900">
              No applications yet
            </h3>
            
            <p className="mt-1 text-sm text-gray-500">
              Create your first application to start using Notify Pro.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {applications.map((app) => (
              <article
                key={app.id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                      <Globe size={22} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-gray-900">
                        {app.name}
                      </h3>
                      <p className="truncate text-sm text-gray-500">
                        {app.websiteUrl}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      app.status === "active"
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {app.status}
                  </span>
                </div>

                <div className="mt-5 border-t border-gray-100 pt-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                    Public application ID
                  </p>

                  <p className="mt-1 break-all font-mono text-sm text-gray-700">
                    {app.appId}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3">
                    {app.platforms.map((platform) => (
                      <span
                        key={platform}
                        className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium capitalize text-gray-600"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <span className="text-xs text-gray-400">
                      {app.createdAt
                        ? new Date(app.createdAt).toLocaleDateString()
                        : ""}
                    </span>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openUsage(app)}
                        className="flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
                      >
                        <ChartNoAxesCombined size={15} />
                        View Usage
                      </button>

                      <button
                        type="button"
                        onClick={() => openLimits(app)}
                        className="flex items-center gap-2 rounded-lg border border-purple-200 px-3 py-2 text-sm font-medium text-purple-700 hover:bg-purple-50"
                      >
                        <Settings2 size={15} />
                        API Limits
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setError("");
                          setSuccess("");
                          setRegenerateTarget(app);
                        }}
                        className="flex items-center gap-2 rounded-lg border border-amber-200 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50"
                      >
                        <RefreshCw size={15} />
                        Regenerate Key
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditing(app)}
                        className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                      >
                        <Pencil size={15} />
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={
                          statusUpdatingId !== null || deletingId !== null
                        }
                        onClick={() =>
                          setPendingAction({
                            type:
                              app.status === "active" ? "suspend" : "activate",
                            app,
                          })
                        }
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${
                          app.status === "active"
                            ? "border-gray-200 text-gray-700 hover:bg-gray-50"
                            : "border-green-200 text-green-700 hover:bg-green-50"
                        }`}
                      >
                        <Power size={15} />
                        {statusUpdatingId === app.id
                          ? "Updating..."
                          : app.status === "active"
                            ? "Suspend"
                            : "Activate"}
                      </button>

                      <button
                        type="button"
                        disabled={
                          statusUpdatingId !== null || deletingId !== null
                        }
                        onClick={() =>
                          setPendingAction({
                            type: "delete",
                            app,
                          })
                        }
                        className="flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                        {deletingId === app.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Application Usage & Monitoring Modal */}
      {usageTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="usage-modal-title"
        >
          <div className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-5">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                  <Activity size={22} />
                </div>

                <div>
                  <h2
                    id="usage-modal-title"
                    className="text-lg font-semibold text-gray-900"
                  >
                    API Usage & Monitoring
                  </h2>
                  <p className="text-sm text-gray-500">
                    {usageTarget.name}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={refreshUsage}
                  disabled={usageLoading}
                  className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  <RefreshCw
                    size={15}
                    className={usageLoading ? "animate-spin" : ""}
                  />
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setUsageTarget(null);
                    setUsageData(null);
                  }}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                  aria-label="Close usage dashboard"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
              <div>
                <h3 className="font-semibold text-gray-900">
                  Usage overview
                </h3>
                <p className="text-xs text-gray-500">
                  Monitor API activity and request performance.
                </p>
              </div>

              <select
                value={usageDays}
                onChange={(event) => changeUsageRange(event.target.value)}
                disabled={usageLoading}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-700 outline-none focus:border-blue-500"
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
              </select>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {usageError && (
                <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {usageError}
                </div>
              )}

              {usageLoading && !usageData ? (
                <div className="py-16 text-center text-sm text-gray-500">
                  <RefreshCw
                    className="mx-auto mb-3 animate-spin"
                    size={24}
                  />
                  Loading usage analytics...
                </div>
              ) : usageData ? (
                <div className="space-y-7">
                  {/* Monthly API Quota */}
                  {quota && (
                    <section className="rounded-xl border border-gray-200 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            Monthly API Quota
                          </h3>
                          <p className="mt-1 text-xs text-gray-500">
                            Current monthly API request consumption.
                          </p>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            quotaExceeded
                              ? "bg-red-100 text-red-700"
                              : quotaWarning
                                ? "bg-amber-100 text-amber-700"
                                : "bg-green-100 text-green-700"
                          }`}
                        >
                          {quotaExceeded
                            ? "Quota exceeded"
                            : quotaWarning
                              ? "Usage warning"
                              : "Within limits"}
                        </span>
                      </div>

                      <div className="mt-5">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            Monthly usage
                          </span>
                          <span className="text-sm font-semibold text-gray-900">
                            {quotaPercentage}%
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className={`h-full rounded-full transition-all ${
                              quotaExceeded
                                ? "bg-red-500"
                                : quotaWarning
                                  ? "bg-amber-500"
                                  : "bg-blue-600"
                            }`}
                            style={{
                              width: `${Math.min(quotaPercentage, 100)}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <div>
                          <p className="text-xs text-gray-500">Used</p>
                          <p className="mt-1 text-xl font-bold text-gray-900">
                            {quota.used.toLocaleString()}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Remaining</p>
                          <p className="mt-1 text-xl font-bold text-gray-900">
                            {quota.remaining.toLocaleString()}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Monthly limit</p>
                          <p className="mt-1 text-xl font-bold text-gray-900">
                            {quota.limit.toLocaleString()}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Requests/minute
                          </p>
                          <p className="mt-1 text-xl font-bold text-gray-900">
                            {quota.requestsPerMinute.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {(quotaWarning || quotaExceeded) && (
                        <div
                          className={`mt-5 rounded-lg border p-3 text-sm ${
                            quotaExceeded
                              ? "border-red-200 bg-red-50 text-red-800"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          {quotaExceeded
                            ? "Monthly API quota has been exhausted. Further API requests will be rejected."
                            : `You have used ${quotaPercentage}% of your monthly API quota. Consider increasing your limit.`}
                        </div>
                      )}

                      <p className="mt-4 text-xs text-gray-500">
                        Usage resets on{" "}
                        {new Date(quota.resetAt).toLocaleDateString()}.
                        {" "}Monthly period: {quota.period} (UTC).
                      </p>

                      <button
                        type="button"
                        onClick={() => openLimits(usageTarget)}
                        className="mt-4 flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800"
                      >
                        <Settings2 size={15} />
                        Configure API limits
                      </button>
                    </section>
                  )}

                  {!quota && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                      Monthly quota information is not available in the API
                      response. Please verify the backend usage response.
                    </div>
                  )}

                  {/* Summary cards */}
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="rounded-xl border border-gray-200 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">
                          Total Requests
                        </span>
                        <Activity className="text-blue-600" size={20} />
                      </div>
                      <p className="mt-3 text-2xl font-bold text-gray-900">
                        {usageData.summary.totalRequests.toLocaleString()}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">
                          Successful Requests
                        </span>
                        <CheckCircle2 className="text-green-600" size={20} />
                      </div>
                      <p className="mt-3 text-2xl font-bold text-green-700">
                        {usageData.summary.successfulRequests.toLocaleString()}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">
                          Failed Requests
                        </span>
                        <AlertCircle className="text-red-600" size={20} />
                      </div>
                      <p className="mt-3 text-2xl font-bold text-red-700">
                        {usageData.summary.failedRequests.toLocaleString()}
                      </p>
                    </div>

                    <div className="rounded-xl border border-gray-200 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">
                          Avg. Response Time
                        </span>
                        <Clock3 className="text-purple-600" size={20} />
                      </div>
                      <p className="mt-3 text-2xl font-bold text-gray-900">
                        {usageData.summary.averageResponseTime}
                        <span className="ml-1 text-sm font-normal text-gray-500">
                          ms
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Daily chart */}
                  <section className="rounded-xl border border-gray-200 p-5">
                    <div className="mb-5">
                      <h3 className="font-semibold text-gray-900">
                        Daily API Requests
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        Daily request volume during the selected period.
                      </p>
                    </div>

                    {usageData.dailyStats.length === 0 ? (
                      <p className="py-10 text-center text-sm text-gray-400">
                        No usage data available for this period.
                      </p>
                    ) : (
                      <div className="flex h-52 items-end gap-2 overflow-x-auto pb-2">
                        {usageData.dailyStats.map((day) => {
                          const maxRequests = Math.max(
                            ...usageData.dailyStats.map(
                              (item) => item.totalRequests
                            ),
                            1
                          );

                          const height = Math.max(
                            4,
                            (day.totalRequests / maxRequests) * 100
                          );

                          return (
                            <div
                              key={day._id}
                              className="group flex min-w-8 flex-1 flex-col items-center justify-end gap-2"
                              title={`${day._id}: ${day.totalRequests} requests`}
                            >
                              <span className="text-[10px] text-gray-500">
                                {day.totalRequests}
                              </span>

                              <div
                                className="flex w-full max-w-12 flex-col justify-end overflow-hidden rounded-t-md bg-gray-100"
                                style={{ height: `${height}%` }}
                              >
                                <div
                                  className="w-full bg-red-400"
                                  style={{
                                    height: `${
                                      (day.failedRequests /
                                        Math.max(day.totalRequests, 1)) *
                                      100
                                    }%`,
                                  }}
                                />
                                <div className="w-full flex-1 bg-blue-500" />
                              </div>

                              <span className="whitespace-nowrap text-[10px] text-gray-400">
                                {day._id.slice(5)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-5 border-t border-gray-100 pt-3">
                      <span className="flex items-center gap-2 text-xs text-gray-500">
                        <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
                        Successful
                      </span>
                      <span className="flex items-center gap-2 text-xs text-gray-500">
                        <span className="h-2.5 w-2.5 rounded-sm bg-red-400" />
                        Failed
                      </span>
                    </div>
                  </section>

                  {/* Request history */}
                  <section className="overflow-hidden rounded-xl border border-gray-200">
                    <div className="border-b border-gray-200 p-5">
                      <h3 className="font-semibold text-gray-900">
                        API Request History
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {usageData.pagination.total} requests recorded.
                      </p>
                    </div>

                    {usageData.requests.length === 0 ? (
                      <p className="p-10 text-center text-sm text-gray-400">
                        No API requests found.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                            <tr>
                              <th className="px-4 py-3">Endpoint</th>
                              <th className="px-4 py-3">Method</th>
                              <th className="px-4 py-3">Source</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3">Response</th>
                              <th className="px-4 py-3">Date</th>
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-gray-100">
                            {usageData.requests.map((request) => (
                              <tr
                                key={request._id}
                                className="hover:bg-gray-50"
                              >
                                <td className="max-w-64 truncate px-4 py-3 font-mono text-xs text-gray-700">
                                  {request.endpoint}
                                </td>

                                <td className="px-4 py-3">
                                  <span className="rounded bg-gray-100 px-2 py-1 text-xs font-medium">
                                    {request.method}
                                  </span>
                                </td>

                                <td className="px-4 py-3 text-xs text-gray-600">
                                  {request.source === "public_sdk"
                                    ? "Public SDK"
                                    : "Private API"}
                                </td>

                                <td className="px-4 py-3">
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                      request.statusCode < 400
                                        ? "bg-green-50 text-green-700"
                                        : "bg-red-50 text-red-700"
                                    }`}
                                  >
                                    {request.statusCode}
                                  </span>
                                </td>

                                <td className="px-4 py-3 text-gray-600">
                                  {request.responseTimeMs} ms
                                </td>

                                <td className="whitespace-nowrap px-4 py-3 text-xs text-gray-500">
                                  {new Date(
                                    request.createdAt
                                  ).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Pagination */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 p-4">
                      <span className="text-xs text-gray-500">
                        Page {usageData.pagination.page} of{" "}
                        {Math.max(usageData.pagination.totalPages, 1)}
                      </span>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={
                            usageLoading || usageData.pagination.page <= 1
                          }
                          onClick={() =>
                            changeUsagePage(usageData.pagination.page - 1)
                          }
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                          aria-label="Previous page"
                        >
                          <ChevronLeft size={17} />
                        </button>

                        <button
                          type="button"
                          disabled={
                            usageLoading ||
                            usageData.pagination.page >=
                              usageData.pagination.totalPages
                          }
                          onClick={() =>
                            changeUsagePage(usageData.pagination.page + 1)
                          }
                          className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:opacity-40"
                          aria-label="Next page"
                        >
                          <ChevronRight size={17} />
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              ) : !usageError ? (
                <p className="py-12 text-center text-sm text-gray-500">
                  No usage information available.
                </p>
              ) : null}
            </div>

            <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-400">
              Usage data includes authenticated requests recorded by Notify
              Pro.
            </div>
          </div>
        </div>
      )}

      {/* API Limits Settings Modal */}
      {limitsTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="limits-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="limits-modal-title"
                  className="text-lg font-semibold text-gray-900"
                >
                  API Usage Limits
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {limitsTarget.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setLimitsTarget(null)}
                disabled={limitsSaving}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close limits settings"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateLimits} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="monthly-quota"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Monthly API quota
                </label>

                <input
                  id="monthly-quota"
                  type="number"
                  min={1}
                  max={10000000}
                  required
                  value={limitsForm.monthlyQuota}
                  onChange={(event) =>
                    setLimitsForm((current) => ({
                      ...current,
                      monthlyQuota: Number(event.target.value),
                    }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Maximum requests allowed per calendar month.
                </p>
              </div>

              <div>
                <label
                  htmlFor="requests-per-minute"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Requests per minute
                </label>

                <input
                  id="requests-per-minute"
                  type="number"
                  min={1}
                  max={100000}
                  required
                  value={limitsForm.requestsPerMinute}
                  onChange={(event) =>
                    setLimitsForm((current) => ({
                      ...current,
                      requestsPerMinute: Number(event.target.value),
                    }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />

                <p className="mt-1 text-xs text-gray-500">
                  Maximum requests allowed within one minute.
                </p>
              </div>

              <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-800">
                <p className="font-medium">Quota warning threshold: 80%</p>
                <p className="mt-1 text-xs">
                  Your application receives a warning when monthly usage
                  reaches 80%. This threshold is managed by the backend.
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setLimitsTarget(null)}
                  disabled={limitsSaving}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={limitsSaving}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {limitsSaving ? "Saving..." : "Save Limits"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* API Key Regeneration Confirmation Modal */}
      {regenerateTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="regenerate-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-amber-100 p-3 text-amber-700">
                <KeyRound size={22} />
              </div>

              <h2
                id="regenerate-title"
                className="text-lg font-semibold text-gray-900"
              >
                Regenerate API Key?
              </h2>
            </div>

            <p className="mt-4 text-sm leading-6 text-gray-600">
              Are you sure you want to regenerate the API key for{" "}
              <strong>{regenerateTarget.name}</strong>? The old API key will
              immediately stop working. You will need to update your
              integration with the new key.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={regenerating}
                onClick={() => setRegenerateTarget(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={regenerating}
                onClick={handleRegenerateApiKey}
                className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw size={15} />
                {regenerating ? "Regenerating..." : "Confirm Regeneration"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Application Action Confirmation Modal */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="action-modal-title"
        >
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <div
                className={`rounded-full p-3 ${
                  pendingAction.type === "delete"
                    ? "bg-red-100 text-red-700"
                    : pendingAction.type === "suspend"
                      ? "bg-amber-100 text-amber-700"
                      : "bg-green-100 text-green-700"
                }`}
              >
                {pendingAction.type === "delete" ? (
                  <Trash2 size={22} />
                ) : (
                  <Power size={22} />
                )}
              </div>

              <h2
                id="action-modal-title"
                className="text-lg font-semibold text-gray-900"
              >
                {pendingAction.type === "delete"
                  ? "Delete Application?"
                  : pendingAction.type === "suspend"
                    ? "Suspend Application?"
                    : "Activate Application?"}
              </h2>
            </div>

            <p className="mt-4 text-sm leading-6 text-gray-600">
              {pendingAction.type === "delete" ? (
                <>
                  You are about to permanently delete{" "}
                  <strong>{pendingAction.app.name}</strong>.
                  <br />
                  <br />
                  This will also permanently delete all associated subscribers,
                  devices, and campaigns. This action cannot be undone.
                </>
              ) : pendingAction.type === "suspend" ? (
                <>
                  Are you sure you want to suspend{" "}
                  <strong>{pendingAction.app.name}</strong>? Its public API and
                  campaign delivery will stop until you activate it again.
                </>
              ) : (
                <>
                  Are you sure you want to activate{" "}
                  <strong>{pendingAction.app.name}</strong> again? Its public
                  application functionality will become available.
                </>
              )}
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={statusUpdatingId !== null || deletingId !== null}
                onClick={() => setPendingAction(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={statusUpdatingId !== null || deletingId !== null}
                onClick={confirmPendingAction}
                className={`rounded-lg px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                  pendingAction.type === "delete"
                    ? "bg-red-600 hover:bg-red-700"
                    : pendingAction.type === "suspend"
                      ? "bg-amber-600 hover:bg-amber-700"
                      : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {deletingId
                  ? "Deleting..."
                  : statusUpdatingId
                    ? "Updating..."
                    : pendingAction.type === "delete"
                      ? "Permanently Delete"
                      : pendingAction.type === "suspend"
                        ? "Confirm Suspend"
                        : "Confirm Activate"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
