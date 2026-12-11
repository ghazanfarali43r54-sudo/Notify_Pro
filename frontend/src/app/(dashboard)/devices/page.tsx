"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Smartphone,
  Globe,
  Monitor,
  RefreshCw,
  Search,
  Tablet,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import { getApplications } from "@/services/appService";
import { getDevices } from "@/services/deviceService";

import type { Application } from "@/types/app";
import type { Device } from "@/types/device";

export default function DevicesPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedAppId, setSelectedAppId] = useState("");

  const [devices, setDevices] = useState<Device[]>([]);
  const [search, setSearch] = useState("");

  const [loadingApps, setLoadingApps] = useState(true);

  // Devices loading is derived from these values (no setState in effect)
  const [devicesReloadKey, setDevicesReloadKey] = useState(0);
  const [loadedKey, setLoadedKey] = useState("");

  const requestKey = selectedAppId
    ? `${selectedAppId}:${devicesReloadKey}`
    : "";
  const loadingDevices = requestKey !== "" && loadedKey !== requestKey;

  const [error, setError] = useState("");

  // Load customer's applications when the page opens
  useEffect(() => {
    let ignore = false;

    async function loadApplications() {
      try {
        const result = await getApplications();

        if (ignore) return;

        setApplications(result.apps);

        if (result.apps.length > 0) {
          const savedAppId = window.localStorage.getItem("deviceAppId");
          const initialApp = result.apps.find((app) => app.id === savedAppId);
          setSelectedAppId(initialApp?.id ?? result.apps[0].id);
        } else {
          setSelectedAppId("");
          setDevices([]);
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

  // Load devices for the selected application
  useEffect(() => {
    if (!selectedAppId) return;

    let ignore = false;
    const key = `${selectedAppId}:${devicesReloadKey}`;

    async function loadDevices() {
      try {
        const result = await getDevices(selectedAppId);

        if (ignore) return;

        setDevices(result.devices);
        setError("");
      } catch (err) {
        if (ignore) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load devices."
        );
      } finally {
        if (!ignore) {
          setLoadedKey(key);
        }
      }
    }

    void loadDevices();

    return () => {
      ignore = true;
    };
  }, [selectedAppId, devicesReloadKey]);

  function refreshDevices() {
    setError("");
    setDevicesReloadKey((key) => key + 1);
  }

  // Search loaded devices
  const filteredDevices = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return devices;

    return devices.filter((device) => {
      return (
        device.deviceId?.toLowerCase().includes(value) ||
        device.browser?.toLowerCase().includes(value) ||
        device.platform?.toLowerCase().includes(value) ||
        device.subscriber?.name?.toLowerCase().includes(value) ||
        device.subscriber?.email?.toLowerCase().includes(value) ||
        device.subscriber?.externalId?.toLowerCase().includes(value)
      );
    });
  }, [devices, search]);

  const activeCount = devices.filter(
    (device) => device.status === "active"
  ).length;

  const inactiveCount = devices.filter(
    (device) => device.status === "inactive"
  ).length;

  const webCount = devices.filter(
    (device) => device.platform === "web"
  ).length;

  function getPlatformIcon(platform: string) {
    switch (platform) {
      case "web":
        return Globe;
      case "android":
        return Smartphone;
      case "ios":
        return Tablet;
      default:
        return Monitor;
    }
  }

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Devices</h1>

        <p className="mt-1 text-sm text-gray-500">
          View browsers and devices registered with your applications.
        </p>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Application selector */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="device-app"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          Select application
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <select
            id="device-app"
            value={selectedAppId}
            onChange={(event) => {
              const appId = event.target.value;
              setSelectedAppId(appId);
              if (appId) {
                window.localStorage.setItem("deviceAppId", appId);
              } else {
                window.localStorage.removeItem("deviceAppId");
              }
              setSearch("");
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
            onClick={refreshDevices}
            disabled={!selectedAppId || loadingDevices}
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
            Create an application first to view its devices.
          </p>
        </div>
      )}

      {selectedAppId && (
        <>
          {/* Statistics */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Total devices</p>
                <Monitor size={20} className="text-blue-600" />
              </div>

              <p className="mt-3 text-2xl font-bold text-gray-900">
                {devices.length}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Active devices</p>
                <CheckCircle2 size={20} className="text-green-600" />
              </div>

              <p className="mt-3 text-2xl font-bold text-gray-900">
                {activeCount}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Inactive devices</p>
                <XCircle size={20} className="text-red-500" />
              </div>

              <p className="mt-3 text-2xl font-bold text-gray-900">
                {inactiveCount}
              </p>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">Web devices</p>
                <Globe size={20} className="text-purple-600" />
              </div>

              <p className="mt-3 text-2xl font-bold text-gray-900">
                {webCount}
              </p>
            </div>
          </div>

          {/* Devices table */}
          <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  Registered devices
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {filteredDevices.length} of {devices.length} devices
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
                  placeholder="Search devices..."
                  className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {loadingDevices ? (
              <div className="py-10 text-center text-sm text-gray-500">
                Loading devices...
              </div>
            ) : filteredDevices.length === 0 ? (
              <div className="py-10 text-center">
                <Smartphone size={36} className="mx-auto text-gray-400" />

                <h3 className="mt-3 font-semibold text-gray-900">
                  {devices.length === 0
                    ? "No devices registered"
                    : "No matching devices"}
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  {devices.length === 0
                    ? "Devices will appear here when visitors subscribe through your website."
                    : "Try searching with another device, browser or subscriber."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead>
                    <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                      <th className="px-4 py-3 font-medium">Device</th>
                      <th className="px-4 py-3 font-medium">Subscriber</th>
                      <th className="px-4 py-3 font-medium">Platform</th>
                      <th className="px-4 py-3 font-medium">Browser</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Last seen</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredDevices.map((device) => {
                      const PlatformIcon = getPlatformIcon(device.platform);

                      return (
                        <tr
                          key={device.id}
                          className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                                <PlatformIcon size={19} />
                              </div>

                              <div>
                                <p className="font-medium text-gray-900">
                                  {device.platform.toUpperCase()} device
                                </p>

                                <p className="mt-1 max-w-[180px] truncate font-mono text-xs text-gray-500">
                                  {device.deviceId}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-4">
                            <p className="font-medium text-gray-900">
                              {device.subscriber?.name || "Unknown"}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              {device.subscriber?.email || "No email"}
                            </p>
                          </td>

                          <td className="px-4 py-4 text-sm capitalize text-gray-600">
                            {device.platform}
                          </td>

                          <td className="px-4 py-4 text-sm text-gray-600">
                            {device.browser || "Unknown"}
                          </td>

                          <td className="px-4 py-4">
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-medium ${
                                device.status === "active"
                                  ? "bg-green-50 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {device.status}
                            </span>
                          </td>

                          <td className="px-4 py-4 text-sm text-gray-500">
                            {device.lastSeenAt
                              ? new Date(device.lastSeenAt).toLocaleString()
                              : "Never"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
