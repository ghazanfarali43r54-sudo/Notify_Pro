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
} from "lucide-react";

import {
  createApplication,
  getApplications,
  updateApplication,
  regenerateApplicationApiKey,
  updateApplicationStatus,
  deleteApplication,
} from "@/services/appService";

import type { Application, Platform } from "@/types/app";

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

  const [regenerateTarget, setRegenerateTarget] = useState<Application | null>(
    null
  );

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

                  <div className="mt-4 flex flex-wrap gap-2">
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
              immediately stop working. You will need to update your integration
              with the new key.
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