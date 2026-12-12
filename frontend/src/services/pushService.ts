import { apiRequest } from "@/lib/api";

interface PushConfigResponse {
  success: boolean;
  vapidPublicKey: string;
}

interface DeviceRegistrationResponse {
  success: boolean;
  message: string;
  device: {
    id: string;
    deviceId: string;
    platform: string;
    status: string;
  };
}

export interface PushSubscriptionResult {
  success: boolean;
  subscription: PushSubscription;
}

// Convert VAPID Base64 URL key into Uint8Array
function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);

  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);

  const output = new Uint8Array(new ArrayBuffer(rawData.length));

  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i);
  }

  return output;
}

// Check browser support
export function isPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

// Fetch public VAPID configuration
export async function getPushConfig(
  publicAppId: string
): Promise<PushConfigResponse> {
  return apiRequest<PushConfigResponse>("/api/devices/config", {
    method: "GET",
    headers: {
      "x-notify-app-id": publicAppId,
    },
  });
}

// Register Service Worker
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration> {
  if (!isPushSupported()) {
    throw new Error("Push notifications are not supported by this browser.");
  }

  return navigator.serviceWorker.register("/sw.js");
}

// Request notification permission
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isPushSupported()) {
    throw new Error("Push notifications are not supported by this browser.");
  }

  return Notification.requestPermission();
}

// Create browser Push Subscription
export async function subscribeToPush(
  publicAppId: string
): Promise<PushSubscriptionResult> {
  const permission = await requestNotificationPermission();

  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  const registration = await registerServiceWorker();

  const existingSubscription =
    await registration.pushManager.getSubscription();

  if (existingSubscription) {
    return {
      success: true,
      subscription: existingSubscription,
    };
  }

  const config = await getPushConfig(publicAppId);

  if (!config.vapidPublicKey) {
    throw new Error("VAPID public key is unavailable.");
  }

  const applicationServerKey = urlBase64ToUint8Array(
    config.vapidPublicKey
  );

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey,
  });

  return {
    success: true,
    subscription,
  };
}

// Get or create a persistent browser device ID
function getBrowserDeviceId(): string {
  const storageKey = "notify_pro_device_id";

  let deviceId = localStorage.getItem(storageKey);

  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem(storageKey, deviceId);
  }

  return deviceId;
}

// Get browser name
function getBrowserName(): string {
  const userAgent = navigator.userAgent;

  if (userAgent.includes("Edg/")) return "Microsoft Edge";
  if (userAgent.includes("Chrome/")) return "Google Chrome";
  if (userAgent.includes("Firefox/")) return "Mozilla Firefox";
  if (userAgent.includes("Safari/")) return "Safari";

  return "Unknown Browser";
}

// Register browser device with Notify Pro backend
export async function registerPushDevice(
  publicAppId: string,
  subscriberId: string,
  subscription: PushSubscription
): Promise<DeviceRegistrationResponse> {
  if (!publicAppId || !subscriberId) {
    throw new Error("Application ID and subscriber ID are required.");
  }

  const subscriptionData = subscription.toJSON();

  if (
    !subscriptionData.endpoint ||
    !subscriptionData.keys?.p256dh ||
    !subscriptionData.keys?.auth
  ) {
    throw new Error("Browser push subscription is incomplete.");
  }

  return apiRequest<DeviceRegistrationResponse>("/api/devices/register", {
    method: "POST",
    headers: {
      "x-notify-app-id": publicAppId,
    },
    body: JSON.stringify({
      subscriberId,
      deviceId: getBrowserDeviceId(),
      platform: "web",
      browser: getBrowserName(),
      pushSubscription: {
        endpoint: subscriptionData.endpoint,
        keys: {
          p256dh: subscriptionData.keys.p256dh,
          auth: subscriptionData.keys.auth,
        },
        expirationTime: subscriptionData.expirationTime ?? null,
      },
    }),
  });
}


interface SubscriberRegistrationResponse {
  success: boolean;
  message: string;
  subscriber: {
    _id: string;
    name?: string;
    email?: string;
    status: string;
  };
}

// Generate a persistent visitor ID for this application
function getExternalId(publicAppId: string): string {
  const storageKey = `notify_pro_visitor_${publicAppId}`;

  let externalId = localStorage.getItem(storageKey);

  if (!externalId) {
    externalId = crypto.randomUUID();
    localStorage.setItem(storageKey, externalId);
  }

  return externalId;
}

// Register visitor as a subscriber
export async function registerPushSubscriber(
  publicAppId: string,
  name?: string,
  email?: string
): Promise<SubscriberRegistrationResponse> {
  const externalId = getExternalId(publicAppId);

  return apiRequest<SubscriberRegistrationResponse>(
    "/api/subscribers/register",
    {
      method: "POST",
      headers: {
        "x-notify-app-id": publicAppId,
      },
      body: JSON.stringify({
        externalId,
        name,
        email,
        consent: {
          granted: true,
        },
      }),
    }
  );
}

// Complete browser notification registration flow
export async function enableWebPush(
  publicAppId: string,
  name?: string,
  email?: string
) {
  // 1. Request browser permission and create subscription
  const pushResult = await subscribeToPush(publicAppId);

  // 2. Register visitor as subscriber
  const subscriberResult = await registerPushSubscriber(
    publicAppId,
    name,
    email
  );

  // 3. Register browser device with backend
  const deviceResult = await registerPushDevice(
    publicAppId,
    subscriberResult.subscriber._id,
    pushResult.subscription
  );

  return {
    success: true,
    subscriber: subscriberResult.subscriber,
    device: deviceResult.device,
  };
}
