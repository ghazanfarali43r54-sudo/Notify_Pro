
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { Device, DevicesResponse } from "@/types/device";

function requireToken(): string {
  const token = getToken();

  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return token;
}

export async function getDevices(appId: string) {
  const result = await apiRequest<{
    success: boolean;
    count: number;
    devices: (Omit<Device, "id"> & {
      id?: string;
      _id?: string;
    })[];
  }>(`/api/devices/${appId}`, {
    method: "GET",
    token: requireToken(),
  });

  return {
    ...result,
    devices: result.devices.map((device) => ({
      ...device,
      id: device.id || device._id || "",
    })),
  } satisfies DevicesResponse;
}
