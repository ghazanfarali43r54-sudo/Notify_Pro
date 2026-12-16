const API_URL = "http://localhost:5001";

const statusElement = document.getElementById("status");
const enableButton = document.getElementById("enableBtn");

function showStatus(message) {
  statusElement.textContent = message;
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

function getBrowserName() {
  const ua = navigator.userAgent;

  if (ua.includes("Edg/")) return "Edge";
  if (ua.includes("Chrome/")) return "Chrome";
  if (ua.includes("Firefox/")) return "Firefox";
  if (ua.includes("Safari/")) return "Safari";

  return "Unknown";
}

async function apiPost(endpoint, appId, body) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-notify-app-id": appId,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || `Request failed: ${response.status}`);
  }

  return data;
}

async function enableNotifications() {
  enableButton.disabled = true;

  try {
    const appId = document.getElementById("appId").value.trim();
    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();

    if (!appId) {
      throw new Error("Please enter your Public App ID.");
    }

    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      throw new Error("This browser does not support Web Push.");
    }

    if (!("Notification" in window)) {
      throw new Error("Notifications are not supported.");
    }

    showStatus("Requesting notification permission...");

    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      throw new Error(`Notification permission: ${permission}`);
    }

    showStatus("Registering service worker...");

    const registration = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;

    showStatus("Getting VAPID public key...");

    const configResponse = await fetch(`${API_URL}/api/devices/config`, {
      headers: {
        "x-notify-app-id": appId,
      },
    });

    const config = await configResponse.json();

    if (!configResponse.ok) {
      throw new Error(config.message || "Could not get push configuration.");
    }

    showStatus("Creating browser push subscription...");

    let subscription = await registration.pushManager.getSubscription();

    // Remove old subscription so it cannot retain an outdated VAPID key.
    if (subscription) {
      const unsubscribed = await subscription.unsubscribe();

      if (!unsubscribed) {
        throw new Error("Could not remove the previous push subscription.");
      }

      console.log("Previous push subscription removed.");
    }

    // Create a fresh subscription using the selected application's VAPID key.
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(config.vapidPublicKey),
    });

    console.log("Fresh push subscription created.");

    showStatus("Registering subscriber...");

    let externalId = localStorage.getItem(`notify_pro_visitor_${appId}`);

    if (!externalId) {
      externalId = crypto.randomUUID();
      localStorage.setItem(`notify_pro_visitor_${appId}`, externalId);
    }

    const subscriberResponse = await apiPost(
      "/api/subscribers/register",
      appId,
      {
        externalId,
        name,
        email,
        consent: { granted: true },
      }
    );

    const subscriber =
      subscriberResponse.subscriber || subscriberResponse.data?.subscriber;

    if (!subscriber?._id) {
      throw new Error(
        "Subscriber registration succeeded but no subscriber ID was returned. Check the API response."
      );
    }

    showStatus("Registering browser device...");

    const deviceStorageKey = `notify_pro_device_id_${appId}`;

    let deviceId = localStorage.getItem(deviceStorageKey);

    if (!deviceId) {
      deviceId = crypto.randomUUID();
      localStorage.setItem(deviceStorageKey, deviceId);
    }

    const subscriptionData = subscription.toJSON();

    await apiPost("/api/devices/register", appId, {
      subscriberId: subscriber._id,
      deviceId,
      platform: "web",
      browser: getBrowserName(),
      pushSubscription: {
        endpoint: subscriptionData.endpoint,
        keys: {
          p256dh: subscriptionData.keys.p256dh,
          auth: subscriptionData.keys.auth,
        },
        expirationTime: subscription.expirationTime ?? null,
      },
    });

    showStatus(
      "Success! Notifications enabled.\n\n" +
        `Subscriber ID: ${subscriber._id}\n` +
        `Device ID: ${deviceId}`
    );
  } catch (error) {
    console.error("Push registration error:", error);
    showStatus("Error: " + error.message);
  } finally {
    enableButton.disabled = false;
  }
}

enableButton.addEventListener("click", enableNotifications);
