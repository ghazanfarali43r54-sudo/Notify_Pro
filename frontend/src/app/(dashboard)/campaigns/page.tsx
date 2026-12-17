
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Megaphone,
  Plus,
  Search,
  Pencil,
  Trash2,
  CalendarClock,
  Send,
  X,
  RefreshCw,
  BarChart3,
} from "lucide-react";

import { getApplications } from "@/services/appService";
import {
  getCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  scheduleCampaign,
  cancelCampaignSchedule,
  sendCampaign,
  getCampaignAnalytics,
  getCampaignDeliveries,
} from "@/services/campaignService";

import type { Application } from "@/types/app";
import type {
  Campaign,
  CampaignChannel,
  CampaignPayload,
  CampaignStatus,
  AudienceType,
  CampaignAnalytics,
  CampaignDeliveryRecord,
} from "@/types/campaign";

const initialForm = {
  name: "",
  title: "",
  message: "",
  imageUrl: "",
  clickUrl: "",
  channels: ["web_push"] as CampaignChannel[],
  audienceType: "all" as AudienceType,
  tagsText: "{}",
  subscriberIdsText: "",
};

const statusLabels: Record<CampaignStatus, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  queued: "Queued",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
};

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

export default function CampaignsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedAppId, setSelectedAppId] = useState("");

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [search, setSearch] = useState("");

  const [loadingApps, setLoadingApps] = useState(true);
  const [saving, setSaving] = useState(false);


  const [campaignsReloadKey, setCampaignsReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");

  const requestKey = selectedAppId
    ? `${selectedAppId}:${campaignsReloadKey}`
    : "";

  const loadingCampaigns =
    requestKey !== "" && loadedKey !== requestKey;

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Analytics modal state
  const [analyticsCampaign, setAnalyticsCampaign] =
    useState<Campaign | null>(null);

  const [analytics, setAnalytics] =
    useState<CampaignAnalytics | null>(null);

  const [deliveries, setDeliveries] =
    useState<CampaignDeliveryRecord[]>([]);

  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");

  const [deliveryStatus, setDeliveryStatus] = useState("");
  const [deliveryPage, setDeliveryPage] = useState(1);

  const [deliveryPagination, setDeliveryPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  });

  const [showForm, setShowForm] = useState(false);
  const [editingCampaign, setEditingCampaign] =
    useState<Campaign | null>(null);

  const [form, setForm] = useState(initialForm);

  const [scheduleValues, setScheduleValues] = useState<
    Record<string, string>
  >({});

  // Clear error message
  useEffect(() => {
    if (!error) return;

    const timeoutId = window.setTimeout(() => setError(""), 1000);

    return () => window.clearTimeout(timeoutId);
  }, [error]);

  // Clear success message
  useEffect(() => {
    if (!success) return;

    const timeoutId = window.setTimeout(() => setSuccess(""), 1000);

    return () => window.clearTimeout(timeoutId);
  }, [success]);

  // Load applications
  useEffect(() => {
    let ignore = false;

    async function loadApplications() {
      try {
        const result = await getApplications();

        if (ignore) return;

        setApplications(result.apps);

        if (result.apps.length > 0) {
          setSelectedAppId(result.apps[0].id);
        }
      } catch (err) {
        if (ignore) return;

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load applications."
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

  // Load campaigns for selected application
  useEffect(() => {
    if (!selectedAppId) return;

    let ignore = false;
    const key = `${selectedAppId}:${campaignsReloadKey}`;

    async function loadCampaigns() {
      try {
        const result = await getCampaigns(selectedAppId);

        if (ignore) return;

        setCampaigns(result.campaigns);
        setError("");
      } catch (err) {
        if (ignore) return;

        setError(
          err instanceof Error
            ? err.message
            : "Failed to load campaigns."
        );
      } finally {
        if (!ignore) {
          setLoadedKey(key);
        }
      }
    }

    void loadCampaigns();

    return () => {
      ignore = true;
    };
  }, [selectedAppId, campaignsReloadKey]);

  // Automatically refresh campaigns while delivery is pending
// Automatically refresh campaigns every 5 seconds
useEffect(() => {
  if (!selectedAppId) return;

  let ignore = false;
  let requestInProgress = false;

  async function refreshCampaignList() {
    if (requestInProgress || ignore) return;

    requestInProgress = true;

    try {
      const result = await getCampaigns(selectedAppId);

      if (!ignore) {
        setCampaigns(result.campaigns);
      }
    } catch (err) {
      console.error("Automatic campaign refresh failed:", err);
    } finally {
      requestInProgress = false;
    }
  }

  // Refresh immediately when application changes
  void refreshCampaignList();

  // Refresh every 5 seconds, even if no campaign is currently active
  const intervalId = window.setInterval(() => {
    void refreshCampaignList();
  }, 5000);

  // Refresh immediately when user returns to this browser tab
  function handleVisibilityChange() {
    if (document.visibilityState === "visible") {
      void refreshCampaignList();
    }
  }

  document.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    ignore = true;
    window.clearInterval(intervalId);
    document.removeEventListener(
      "visibilitychange",
      handleVisibilityChange
    );
  };
}, [selectedAppId]);

  function reloadCampaigns() {
    setCampaignsReloadKey((key) => key + 1);
  }

  function refreshCampaigns() {
    setError("");
    reloadCampaigns();
  }

  // Load campaign analytics and delivery records
  async function loadCampaignAnalytics(
    campaignId: string,
    page = 1,
    status = ""
  ) {
    if (!selectedAppId) return;

    setAnalyticsLoading(true);
    setAnalyticsError("");

    try {
      const [analyticsResponse, deliveriesResponse] = await Promise.all([
        getCampaignAnalytics(selectedAppId, campaignId),

        getCampaignDeliveries(selectedAppId, campaignId, {
          page,
          limit: 10,
          status: status || undefined,
        }),
      ]);

      setAnalytics(analyticsResponse.data);

      setDeliveries(deliveriesResponse.data.deliveries);

      setDeliveryPagination(deliveriesResponse.data.pagination);
    } catch (err) {
      setAnalyticsError(
        err instanceof Error
          ? err.message
          : "Unable to load campaign analytics."
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }

  function handleOpenAnalytics(campaign: Campaign) {
    setAnalyticsCampaign(campaign);
    setAnalytics(null);
    setDeliveries([]);
    setAnalyticsError("");
    setDeliveryStatus("");
    setDeliveryPage(1);

    setDeliveryPagination({
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 0,
    });

    void loadCampaignAnalytics(campaign._id, 1, "");
  }

  function handleCloseAnalytics() {
    setAnalyticsCampaign(null);
    setAnalytics(null);
    setDeliveries([]);
    setAnalyticsError("");
    setAnalyticsLoading(false);
  }

  const filteredCampaigns = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return campaigns;

    return campaigns.filter((campaign) =>
      [
        campaign.name,
        campaign.title || "",
        campaign.message,
        campaign.status,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  }, [campaigns, search]);

  const stats = useMemo(
    () => ({
      total: campaigns.length,
      drafts: campaigns.filter((item) => item.status === "draft").length,
      scheduled: campaigns.filter(
        (item) => item.status === "scheduled"
      ).length,
      completed: campaigns.filter(
        (item) => item.status === "completed"
      ).length,
    }),
    [campaigns]
  );

  function openCreateForm() {
    setEditingCampaign(null);
    setForm(initialForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function openEditForm(campaign: Campaign) {
    setEditingCampaign(campaign);

    setForm({
      name: campaign.name,
      title: campaign.title || "",
      message: campaign.message,
      imageUrl: campaign.imageUrl || "",
      clickUrl: campaign.clickUrl || "",
      channels: campaign.channels,
      audienceType: campaign.audience.type,
      tagsText: JSON.stringify(
        campaign.audience.tags || {},
        null,
        2
      ),
      subscriberIdsText: (
        campaign.audience.subscriberIds || []
      ).join(", "),
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingCampaign(null);
    setForm(initialForm);
  }

  function toggleChannel(channel: CampaignChannel) {
    setForm((current) => ({
      ...current,
      channels: current.channels.includes(channel)
        ? current.channels.filter((item) => item !== channel)
        : [...current.channels, channel],
    }));
  }

  function buildPayload(): CampaignPayload {
    if (!form.name.trim()) {
      throw new Error("Campaign name is required.");
    }

    if (!form.message.trim()) {
      throw new Error("Campaign message is required.");
    }

    if (form.channels.length === 0) {
      throw new Error("Select at least one campaign channel.");
    }

    let audience: CampaignPayload["audience"];

    if (form.audienceType === "tags") {
      let tags: Record<string, string>;

      try {
        tags = JSON.parse(form.tagsText);
      } catch {
        throw new Error("Audience tags must contain valid JSON.");
      }

      if (
        !tags ||
        typeof tags !== "object" ||
        Array.isArray(tags) ||
        Object.values(tags).some(
          (value) => typeof value !== "string"
        )
      ) {
        throw new Error(
          'Tags must be a JSON object with string values, for example {"plan":"premium"}.'
        );
      }

      if (Object.keys(tags).length === 0) {
        throw new Error("Enter at least one audience tag.");
      }

      audience = { type: "tags", tags };
    } else if (form.audienceType === "selected") {
      const subscriberIds = form.subscriberIdsText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      if (subscriberIds.length === 0) {
        throw new Error("Enter at least one subscriber ID.");
      }

      audience = { type: "selected", subscriberIds };
    } else {
      audience = { type: "all" };
    }

    return {
      name: form.name.trim(),
      title: form.title.trim() || undefined,
      message: form.message.trim(),
      imageUrl: form.imageUrl.trim() || undefined,
      clickUrl: form.clickUrl.trim() || undefined,
      channels: form.channels,
      audience,
    };
  }

  async function handleSaveCampaign(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!selectedAppId) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = buildPayload();

      if (editingCampaign) {
        await updateCampaign(
          selectedAppId,
          editingCampaign._id,
          payload
        );

        setSuccess("Campaign updated successfully.");
      } else {
        await createCampaign(selectedAppId, payload);

        setSuccess("Campaign created successfully.");
      }

      closeForm();
      reloadCampaigns();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save campaign."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(campaign: Campaign) {
    if (!selectedAppId) return;

    const confirmed = window.confirm(
      `Delete campaign "${campaign.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteCampaign(selectedAppId, campaign._id);

      setSuccess("Campaign deleted successfully.");
      reloadCampaigns();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete campaign."
      );
    }
  }

  async function handleSchedule(campaign: Campaign) {
    if (!selectedAppId) return;

    const value = scheduleValues[campaign._id];

    if (!value) {
      setError("Select a date and time before scheduling.");
      return;
    }

    const scheduledDate = new Date(value);

    if (Number.isNaN(scheduledDate.getTime())) {
      setError("Please enter a valid schedule date.");
      return;
    }

    try {
      setError("");
      setSuccess("");

      const timezone =
        Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

      await scheduleCampaign(
        selectedAppId,
        campaign._id,
        scheduledDate.toISOString(),
        timezone
      );

      setSuccess("Campaign scheduled successfully.");
      reloadCampaigns();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to schedule campaign."
      );
    }
  }

  async function handleCancelSchedule(campaign: Campaign) {
    if (!selectedAppId) return;

    if (!window.confirm("Cancel this campaign schedule?")) return;

    try {
      setError("");
      setSuccess("");

      await cancelCampaignSchedule(
        selectedAppId,
        campaign._id
      );

      setSuccess(
        "Campaign schedule cancelled. It is now a draft."
      );

      reloadCampaigns();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to cancel campaign schedule."
      );
    }
  }

  async function handleSend(campaign: Campaign) {
    if (!selectedAppId) return;

    if (
      !window.confirm(
        `Send "${campaign.name}" now? This will start its delivery process.`
      )
    ) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      const result = await sendCampaign(
        selectedAppId,
        campaign._id
      );

      setSuccess(
        result.message || "Campaign send request completed."
      );

      reloadCampaigns();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send campaign."
      );
    }
  }

  if (loadingApps) {
    return <div className="p-6">Loading applications...</div>;
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Campaigns</h1>
          <p className="mt-1 text-sm text-gray-500">
            Create, manage, schedule and send notification campaigns.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          disabled={!selectedAppId}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} />
          Create Campaign
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {applications.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <Megaphone
            className="mx-auto mb-3 text-gray-400"
            size={32}
          />
          <h2 className="font-semibold">No applications found</h2>
          <p className="mt-1 text-sm text-gray-500">
            Create an application before managing campaigns.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Total campaigns", stats.total],
              ["Drafts", stats.drafts],
              ["Scheduled", stats.scheduled],
              ["Completed", stats.completed],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl border bg-white p-5"
              >
                <p className="text-sm text-gray-500">{label}</p>
                <p className="mt-2 text-2xl font-bold">{value}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedAppId}
              onChange={(event) =>
                setSelectedAppId(event.target.value)
              }
              className="rounded-lg border bg-white px-3 py-2.5 text-sm"
            >
              {applications.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name}
                </option>
              ))}
            </select>

            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Search campaigns..."
                className="w-full rounded-lg border py-2.5 pl-10 pr-3 text-sm"
              />
            </div>

            <button
              onClick={refreshCampaigns}
              disabled={loadingCampaigns}
              className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={
                  loadingCampaigns ? "animate-spin" : ""
                }
              />
              Refresh
            </button>
          </div>

          <div className="overflow-hidden rounded-xl border bg-white">
            {loadingCampaigns ? (
              <div className="p-10 text-center text-sm text-gray-500">
                Loading campaigns...
              </div>
            ) : filteredCampaigns.length === 0 ? (
              <div className="p-10 text-center">
                <Megaphone
                  className="mx-auto mb-3 text-gray-400"
                  size={32}
                />
                <h2 className="font-semibold">No campaigns found</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Create your first campaign for this application.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-gray-50 text-gray-500">
                    <tr>
                      <th className="px-5 py-4 font-medium">
                        Campaign
                      </th>
                      <th className="px-5 py-4 font-medium">
                        Channels
                      </th>
                      <th className="px-5 py-4 font-medium">
                        Audience
                      </th>
                      <th className="px-5 py-4 font-medium">
                        Status
                      </th>
                      <th className="px-5 py-4 font-medium">
                        Schedule
                      </th>
                      <th className="px-5 py-4 font-medium">
                        Statistics
                      </th>
                      <th className="px-5 py-4 font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y">
                    {filteredCampaigns.map((campaign) => (
                      <tr
                        key={campaign._id}
                        className="hover:bg-gray-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold">
                            {campaign.name}
                          </p>
                          <p className="mt-1 max-w-[220px] truncate text-xs text-gray-500">
                            {campaign.title || campaign.message}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex flex-wrap gap-1">
                            {campaign.channels.map((channel) => (
                              <span
                                key={channel}
                                className="rounded bg-gray-100 px-2 py-1 text-xs"
                              >
                                {channel}
                              </span>
                            ))}
                          </div>
                        </td>

                        <td className="px-5 py-4 capitalize">
                          {campaign.audience?.type || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              campaign.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {statusLabels[campaign.status] ||
                              campaign.status}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-xs text-gray-600">
                          {formatDate(campaign.scheduledAt)}
                        </td>

                        <td className="px-5 py-4 text-xs">
                          <p>
                            Sent: {campaign.statistics?.sent ?? 0}
                          </p>
                          <p>
                            Failed: {campaign.statistics?.failed ?? 0}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <button
                              title="View campaign analytics"
                              onClick={() =>
                                handleOpenAnalytics(campaign)
                              }
                              className="rounded p-2 text-indigo-600 hover:bg-indigo-50"
                            >
                              <BarChart3 size={16} />
                            </button>

                            {campaign.status === "draft" && (
                              <>
                                <button
                                  title="Edit campaign"
                                  onClick={() =>
                                    openEditForm(campaign)
                                  }
                                  className="rounded p-2 text-blue-600 hover:bg-blue-50"
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  title="Delete campaign"
                                  onClick={() =>
                                    void handleDelete(campaign)
                                  }
                                  className="rounded p-2 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 size={16} />
                                </button>

                                <button
                                  title="Send campaign now"
                                  onClick={() =>
                                    void handleSend(campaign)
                                  }
                                  className="rounded p-2 text-green-600 hover:bg-green-50"
                                >
                                  <Send size={16} />
                                </button>
                              </>
                            )}

                            {campaign.status === "draft" && (
                              <div className="flex items-center gap-1">
                                <input
                                  type="datetime-local"
                                  value={
                                    scheduleValues[campaign._id] || ""
                                  }
                                  onChange={(event) =>
                                    setScheduleValues((current) => ({
                                      ...current,
                                      [campaign._id]:
                                        event.target.value,
                                    }))
                                  }
                                  className="w-[175px] rounded border px-2 py-1 text-xs"
                                />

                                <button
                                  title="Schedule campaign"
                                  onClick={() =>
                                    void handleSchedule(campaign)
                                  }
                                  className="rounded p-2 text-purple-600 hover:bg-purple-50"
                                >
                                  <CalendarClock size={16} />
                                </button>
                              </div>
                            )}

                            {campaign.status === "scheduled" && (
                              <button
                                onClick={() =>
                                  void handleCancelSchedule(campaign)
                                }
                                className="rounded p-2 text-orange-600 hover:bg-orange-50"
                                title="Cancel schedule"
                              >
                                <X size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Create / Edit Campaign Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-2xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-lg font-bold">
                  {editingCampaign
                    ? "Edit Campaign"
                    : "Create Campaign"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Campaigns are saved as drafts initially.
                </p>
              </div>

              <button
                onClick={closeForm}
                className="rounded p-2 hover:bg-gray-100"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSaveCampaign}
              className="space-y-4 p-5"
            >
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Campaign name *
                </label>
                <input
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      name: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2"
                  placeholder="Summer sale campaign"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Notification title
                </label>
                <input
                  maxLength={200}
                  value={form.title}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      title: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2"
                  placeholder="Special offer"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Message *
                </label>
                <textarea
                  required
                  maxLength={5000}
                  rows={4}
                  value={form.message}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      message: event.target.value,
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2"
                  placeholder="Write your notification message..."
                />
                <p className="mt-1 text-right text-xs text-gray-400">
                  {form.message.length}/5000
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Image URL
                  </label>
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        imageUrl: event.target.value,
                      })
                    }
                    className="w-full rounded-lg border px-3 py-2"
                    placeholder="https://example.com/image.png"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Click URL
                  </label>
                  <input
                    type="url"
                    value={form.clickUrl}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        clickUrl: event.target.value,
                      })
                    }
                    className="w-full rounded-lg border px-3 py-2"
                    placeholder="https://example.com"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Channels *
                </label>

                <div className="flex flex-wrap gap-4">
                  {(
                    ["web_push", "email", "sms"] as CampaignChannel[]
                  ).map((channel) => (
                    <label
                      key={channel}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={form.channels.includes(channel)}
                        onChange={() => toggleChannel(channel)}
                      />
                      {channel}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Audience *
                </label>

                <select
                  value={form.audienceType}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      audienceType: event.target.value as AudienceType,
                    })
                  }
                  className="w-full rounded-lg border px-3 py-2"
                >
                  <option value="all">All subscribers</option>
                  <option value="tags">Subscribers by tags</option>
                  <option value="selected">
                    Selected subscribers
                  </option>
                </select>
              </div>

              {form.audienceType === "tags" && (
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Audience tags (JSON)
                  </label>
                  <textarea
                    rows={3}
                    value={form.tagsText}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        tagsText: event.target.value,
                      })
                    }
                    className="w-full rounded-lg border px-3 py-2 font-mono text-sm"
                    placeholder={'{"plan":"premium"}'}
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Example: {"{"}&quot;plan&quot;:&quot;premium&quot;{"}"}
                  </p>
                </div>
              )}

              {form.audienceType === "selected" && (
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Subscriber MongoDB IDs
                  </label>
                  <textarea
                    rows={3}
                    value={form.subscriberIdsText}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        subscriberIdsText: event.target.value,
                      })
                    }
                    className="w-full rounded-lg border px-3 py-2"
                    placeholder="ID1, ID2, ID3"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Separate subscriber IDs with commas. Only active,
                    consented subscribers belonging to this application
                    are accepted by the backend.
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg border px-4 py-2 text-sm"
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingCampaign
                    ? "Update Campaign"
                    : "Create Campaign"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Campaign Analytics Modal */}
      {analyticsCampaign && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-8 w-full max-w-5xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-lg font-bold">
                  Campaign Analytics
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {analyticsCampaign.name}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    void loadCampaignAnalytics(
                      analyticsCampaign._id,
                      deliveryPage,
                      deliveryStatus
                    )
                  }
                  disabled={analyticsLoading}
                  className="rounded-lg border p-2 hover:bg-gray-50 disabled:opacity-50"
                  title="Refresh analytics"
                >
                  <RefreshCw
                    size={17}
                    className={
                      analyticsLoading ? "animate-spin" : ""
                    }
                  />
                </button>

                <button
                  onClick={handleCloseAnalytics}
                  className="rounded p-2 hover:bg-gray-100"
                  aria-label="Close analytics"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="max-h-[75vh] space-y-6 overflow-y-auto p-5">
              {analyticsError && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {analyticsError}
                </div>
              )}

              {analyticsLoading && !analytics && (
                <div className="py-10 text-center text-gray-500">
                  <RefreshCw
                    size={22}
                    className="mx-auto animate-spin"
                  />
                  <p className="mt-2">Loading analytics...</p>
                </div>
              )}

              {analytics && (
                <>
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {[
                      {
                        label: "Targeted",
                        value: analytics.statistics.targeted,
                      },
                      {
                        label: "Sent",
                        value: analytics.statistics.sent,
                      },
                      {
                        label: "Failed",
                        value: analytics.statistics.failed,
                      },
                      {
                        label: "Retrying",
                        value: analytics.statistics.retrying,
                      },
                      {
                        label: "Pending",
                        value: analytics.statistics.pending,
                      },
                      {
                        label: "Processing",
                        value: analytics.statistics.processing,
                      },
                      {
                        label: "Retried",
                        value: analytics.statistics.retried,
                      },
                      {
                        label: "Remaining",
                        value: analytics.statistics.remaining,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-lg border p-4"
                      >
                        <p className="text-sm text-gray-500">
                          {stat.label}
                        </p>
                        <h3 className="mt-2 text-2xl font-bold">
                          {stat.value ?? 0}
                        </h3>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">
                          Delivery Records
                        </h3>
                        <p className="text-xs text-gray-500">
                          Total records: {deliveryPagination.total}
                        </p>
                      </div>

                      <select
                        value={deliveryStatus}
                        onChange={(event) => {
                          const status = event.target.value;

                          setDeliveryStatus(status);
                          setDeliveryPage(1);

                          void loadCampaignAnalytics(
                            analyticsCampaign._id,
                            1,
                            status
                          );
                        }}
                        className="rounded-lg border px-3 py-2 text-sm"
                      >
                        <option value="">All statuses</option>
                        <option value="pending">Pending</option>
                        <option value="processing">Processing</option>
                        <option value="retrying">Retrying</option>
                        <option value="sent">Sent</option>
                        <option value="failed">Failed</option>
                      </select>
                    </div>

                    <div className="overflow-x-auto rounded-lg border">
                      <table className="w-full min-w-[650px] text-left text-sm">
                        <thead className="bg-gray-50 text-xs text-gray-500">
                          <tr>
                            <th className="px-4 py-3">DEVICE</th>
                            <th className="px-4 py-3">SUBSCRIBER</th>
                            <th className="px-4 py-3">STATUS</th>
                            <th className="px-4 py-3">ATTEMPTS</th>
                            <th className="px-4 py-3">LAST ERROR</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y">
                          {deliveries.length > 0 ? (
                            deliveries.map((delivery) => (
                              <tr key={delivery._id}>
                                <td className="px-4 py-3">
                                  <p className="font-medium">
                                    {delivery.device?.browser ||
                                      "Unknown"}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    {delivery.device?.platform || "—"}
                                  </p>
                                </td>

                                <td className="px-4 py-3">
                                  {delivery.subscriber?.email ||
                                    delivery.subscriber?.name ||
                                    delivery.subscriber?.externalId ||
                                    "—"}
                                </td>

                                <td className="px-4 py-3">
                                  <span className="rounded-full bg-gray-100 px-2 py-1 text-xs">
                                    {delivery.status}
                                  </span>
                                </td>

                                <td className="px-4 py-3">
                                  {delivery.attempts}/
                                  {delivery.maxAttempts}
                                </td>

                                <td className="max-w-[220px] px-4 py-3 text-xs text-red-600">
                                  {delivery.lastError || "—"}
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td
                                colSpan={5}
                                className="px-4 py-8 text-center text-gray-500"
                              >
                                {analyticsLoading
                                  ? "Loading delivery records..."
                                  : "No delivery records found."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <p className="text-xs text-gray-500">
                        Page {deliveryPagination.page} of{" "}
                        {Math.max(
                          deliveryPagination.totalPages,
                          1
                        )}
                      </p>

                      <div className="flex gap-2">
                        <button
                          disabled={
                            deliveryPage <= 1 || analyticsLoading
                          }
                          onClick={() => {
                            const nextPage = deliveryPage - 1;

                            setDeliveryPage(nextPage);

                            void loadCampaignAnalytics(
                              analyticsCampaign._id,
                              nextPage,
                              deliveryStatus
                            );
                          }}
                          className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
                        >
                          Previous
                        </button>

                        <button
                          disabled={
                            deliveryPage >=
                              deliveryPagination.totalPages ||
                            analyticsLoading ||
                            deliveryPagination.totalPages === 0
                          }
                          onClick={() => {
                            const nextPage = deliveryPage + 1;

                            setDeliveryPage(nextPage);

                            void loadCampaignAnalytics(
                              analyticsCampaign._id,
                              nextPage,
                              deliveryStatus
                            );
                          }}
                          className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
