
const crypto = require("crypto");

const WebhookEvent = require("../models/WebhookEvent");

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const verifySignature = (data, signature, secret) => {
  if (!data || typeof data !== "object" || !signature || !secret) {
    return false;
  }

  // Safepay legacy Payments 2.0 webhook signature:
  // HMAC-SHA512(JSON.stringify(event.data), webhookSecret)
  const payload = JSON.stringify(data);

  const expected = crypto
    .createHmac("sha512", secret)
    .update(payload, "utf8")
    .digest();

  let received;

  try {
    received = Buffer.from(signature, "hex");
  } catch {
    return false;
  }

  if (
    received.length !== expected.length ||
    !/^[a-fA-F0-9]{128}$/.test(signature)
  ) {
    return false;
  }

  return crypto.timingSafeEqual(expected, received);
};

const receiveWebhook = async (event, signature) => {
  const secret = process.env.SAFEPAY_WEBHOOK_SECRET?.trim();

  if (!secret || secret === "YOUR_SANDBOX_WEBHOOK_SECRET") {
    throw createError(
      "Safepay webhook secret is not configured.",
      503
    );
  }

  if (!event || !event.type || !event.token || !event.data) {
    throw createError("Invalid Safepay webhook payload.");
  }

  const valid = verifySignature(event.data, signature, secret);

  if (!valid) {
    throw createError("Invalid Safepay webhook signature.", 401);
  }

  try {
    const savedEvent = await WebhookEvent.create({
      provider: "safepay",
      eventId: event.token,
      eventType: event.type,
      resourceId:
        event.data.id ||
        event.data.transaction_id ||
        event.data.tracker ||
        null,
      status: "received",
      signatureVerified: true,
      processingAttempts: 0,
    });

    console.log("Safepay webhook received:", event.type);

    return {
      received: true,
      duplicate: false,
      eventId: savedEvent.eventId,
      eventType: savedEvent.eventType,
    };
  } catch (error) {
    if (error.code === 11000) {
      return {
        received: true,
        duplicate: true,
        eventId: event.token,
      };
    }

    throw error;
  }
};

module.exports = {
  receiveWebhook,
};
