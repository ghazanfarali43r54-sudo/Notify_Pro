"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  RefreshCw,
  Pencil,
  X,
  Globe,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { getApplications } from "@/services/appService";
import {
  getSubscribers,
  updateSubscriber,
} from "@/services/subscriberService";

import type { Application } from "@/types/app";
import type { Subscriber } from "@/types/subscriber";

export default function SubscribersPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedAppId, setSelectedAppId] = useState("");

  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [search, setSearch] = useState("");

  const [loadingApps, setLoadingApps] = useState(true);
  const [saving, setSaving] = useState(false);

  // Subscribers loading is derived from these two values (no setState in effect)
  const [subsReloadKey, setSubsReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");

  const requestKey = selectedAppId ? `${selectedAppId}:${subsReloadKey}` : "";
  const loadingSubscribers = requestKey !== "" && loadedKey !== requestKey;

  const [editingSubscriber, setEditingSubscriber] =
    useState<Subscriber | null>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    tags: "{}",
  });

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!success) return;

    const timeoutId = window.setTimeout(() => setSuccess(""), 1000);
    return () => window.clearTimeout(timeoutId);
  }, [success]);

  // Load customer's applications when the page opens
  useEffect(() => {
    let ignore = false;

    async function loadApplications() {
      try {
        const result = await getApplications();

        if (ignore) return;

        setApplications(result.apps);

        if (result.apps.length > 0) {
          const savedAppId = window.localStorage.getItem("subscriberAppId");
          const initialApp = result.apps.find((app) => app.id === savedAppId);
          setSelectedAppId(initialApp?.id ?? result.apps[0].id);
        } else {
          setSelectedAppId("");
          setSubscribers([]);
        }
      } catch (err) {
        if (ignore) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load applications."
        );
      } finally {
        if (!ignore) {
          setLoadingApps(false);
        }
      }
    }

    void loadApplications();

    return () => {
      ignore = true;
    };
  }, []);

  // Load subscribers for the selected application
  useEffect(() => {
    if (!selectedAppId) return;

    let ignore = false;
    const key = `${selectedAppId}:${subsReloadKey}`;

    async function loadSubscribers() {
      try {
        const result = await getSubscribers(selectedAppId);

        if (ignore) return;

        setSubscribers(result.subscribers);
        setError("");
      } catch (err) {
        if (ignore) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load subscribers."
        );
      } finally {
        if (!ignore) {
          setLoadedKey(key);
        }
      }
    }

    void loadSubscribers();

    return () => {
      ignore = true;
    };
  }, [selectedAppId, subsReloadKey]);

  function refreshSubscribers() {
    setError("");
    setSubsReloadKey((key) => key + 1);
  }

  // Search subscribers on frontend
  const filteredSubscribers = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    if (!searchValue) return subscribers;

    return subscribers.filter((subscriber) => {
      return (
        subscriber.name?.toLowerCase().includes(searchValue) ||
        subscriber.email?.toLowerCase().includes(searchValue) ||
        subscriber.externalId?.toLowerCase().includes(searchValue) ||
        subscriber._id.toLowerCase().includes(searchValue)
      );
    });
  }, [subscribers, search]);

  // Open edit form
  function startEditing(subscriber: Subscriber) {
    setEditingSubscriber(subscriber);

    setForm({
      name: subscriber.name || "",
      email: subscriber.email || "",
      tags: JSON.stringify(subscriber.tags || {}, null, 2),
    });

    setError("");
    setSuccess("");
  }

  // Close edit form
  function closeEditing() {
    setEditingSubscriber(null);

    setForm({
      name: "",
      email: "",
      tags: "{}",
    });
  }

  // Save subscriber changes
  async function handleUpdate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingSubscriber || !selectedAppId) return;

    setError("");
    setSuccess("");

    let parsedTags: unknown;

    try {
      parsedTags = JSON.parse(form.tags);
    } catch {
      setError("Tags must contain valid JSON.");
      return;
    }

    if (
      parsedTags === null ||
      typeof parsedTags !== "object" ||
      Array.isArray(parsedTags)
    ) {
      setError("Tags must be a JSON object.");
      return;
    }

    const tags = parsedTags as Record<string, unknown>;

    if (Object.values(tags).some((value) => typeof value !== "string")) {
      setError("Every tag value must be a string.");
      return;
    }

    setSaving(true);

    try {
      await updateSubscriber(selectedAppId, editingSubscriber._id, {
        name: form.name.trim(),
        email: form.email.trim(),
        tags: tags as Record<string, string>,
      });

      setSuccess("Subscriber updated successfully.");
      closeEditing();

      // Reload the subscribers list
      setSubsReloadKey((key) => key + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update subscriber."
      );
    } finally {
      setSaving(false);
    }
  }

  const activeCount = subscribers.filter(
    (subscriber) => subscriber.status === "active"
  ).length;

  const unsubscribedCount = subscribers.filter(
    (subscriber) => subscriber.status === "unsubscribed"
  ).length;

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscribers</h1>

        <p className="mt-1 text-sm text-gray-500">
          View and manage the people subscribed to your applications.
        </p>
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

      {/* Application selector */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="subscriber-app"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Select application
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <select
            id="subscriber-app"
            value={selectedAppId}
            onChange={(event) => {
              const appId = event.target.value;
              setSelectedAppId(appId);
              if (appId) {
                window.localStorage.setItem("subscriberAppId", appId);
              } else {
                window.localStorage.removeItem("subscriberAppId");
              }
              setSearch("");
              setSuccess("");
              setError("");
            }}
            disabled={loadingApps || applications.length === 0}
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            {applications.length === 0 && (
              <option value="">No applications available</option>
            )}

            {applications.map((app) => (
              <option key={app.id} value={app.id}>
                {app.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={refreshSubscribers}
            disabled={!selectedAppId || loadingSubscribers}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </section>

      {/* No applications */}
      {!loadingApps && applications.length === 0 && (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <Globe size={36} className="mx-auto text-gray-400" />

          <h3 className="mt-3 font-semibold text-gray-900">
            No applications found
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Create an application first to manage its subscribers.
          </p>
        </div>
      )}

      {/* Subscriber statistics */}
      {selectedAppId && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Total subscribers</p>
                <Users size={20} className="text-blue-600" />
              </div>

              <p className="mt-3 text-2xl font-bold text-gray-900">
                {subscribers.length}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Active subscribers</p>
                <CheckCircle2 size={20} className="text-green-600" />
              </div>

              <p className="mt-3 text-2xl font-bold text-gray-900">
                {activeCount}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Unsubscribed</p>
                <XCircle size={20} className="text-red-500" />
              </div>

              <p className="mt-3 text-2xl font-bold text-gray-900">
                {unsubscribedCount}
              </p>
            </div>
          </div>

          {/* Search */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  All subscribers
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {filteredSubscribers.length} of {subscribers.length}{" "}
                  subscribers
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search subscribers..."
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {loadingSubscribers ? (
              <div className="py-10 text-center text-sm text-gray-500">
                Loading subscribers...
              </div>
            ) : filteredSubscribers.length === 0 ? (
              <div className="py-10 text-center">
                <Users size={35} className="mx-auto text-gray-400" />

                <h3 className="mt-3 font-semibold text-gray-900">
                  {subscribers.length === 0
                    ? "No subscribers yet"
                    : "No matching subscribers"}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {subscribers.length === 0
                    ? "Subscribers will appear here when visitors subscribe through your website."
                    : "Try searching with another name, email or ID."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[750px] text-left">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-4 py-3 font-medium">Subscriber</th>
                      <th className="px-4 py-3 font-medium">External ID</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Consent</th>
                      <th className="px-4 py-3 font-medium">Date added</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Action
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredSubscribers.map((subscriber) => (
                      <tr
                        key={subscriber._id}
                        className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                      >
                        <td className="px-4 py-4">
                          <p className="font-medium text-gray-900">
                            {subscriber.name || "Unnamed subscriber"}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            {subscriber.email || "No email"}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-600">
                          {subscriber.externalId || "—"}
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              subscriber.status === "active"
                                ? "bg-green-50 text-green-700"
                                : "bg-red-50 text-red-700"
                            }`}
                          >
                            {subscriber.status}
                          </span>
                        </td>

                        <td className="px-4 py-4">
                          <span
                            className={`text-sm ${
                              subscriber.consent?.granted
                                ? "text-green-700"
                                : "text-red-600"
                            }`}
                          >
                            {subscriber.consent?.granted
                              ? "Granted"
                              : "Not granted"}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-sm text-gray-500">
                          {subscriber.createdAt
                            ? new Date(
                                subscriber.createdAt
                              ).toLocaleDateString()
                            : "—"}
                        </td>

                        <td className="px-4 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => startEditing(subscriber)}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                          >
                            <Pencil size={15} />
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Edit subscriber modal */}
      {editingSubscriber && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="my-auto w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Edit subscriber
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Update subscriber information and tags.
                </p>
              </div>

              <button
                type="button"
                onClick={closeEditing}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close edit form"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label
                  htmlFor="subscriber-name"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Name
                </label>

                <input
                  id="subscriber-name"
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="subscriber-email"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Email
                </label>

                <input
                  id="subscriber-email"
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="subscriber-tags"
                  className="mb-2 block text-sm font-medium text-gray-700"
                >
                  Tags (JSON format)
                </label>

                <textarea
                  id="subscriber-tags"
                  rows={5}
                  value={form.tags}
                  onChange={(event) =>
                    setForm({ ...form, tags: event.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-4 py-3 font-mono text-sm outline-none focus:border-blue-500"
                  placeholder={'{\n  "plan": "premium"\n}'}
                />

                <p className="mt-1 text-xs text-gray-500">
                  Enter tags as a JSON object. Every value must be a string.
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeEditing}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
