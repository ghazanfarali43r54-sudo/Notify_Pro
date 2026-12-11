
export type DevicePlatform = "web" | "android" | "ios";

export type DeviceStatus = "active" | "inactive";

export interface DeviceSubscriber {
  name?: string;
  email?: string;
  externalId?: string;
}

export interface Device {
  id: string;
  subscriber: DeviceSubscriber | null;
  deviceId: string;
  platform: DevicePlatform;
  browser?: string;
  status: DeviceStatus;
  lastSeenAt?: string;
  createdAt?: string;
}

export interface DevicesResponse {
  success: boolean;
  count: number;
  devices: Device[];
}
