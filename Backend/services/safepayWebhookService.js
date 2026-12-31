
const crypto = require("crypto");
const WebhookEvent = require("../models/WebhookEvent");

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const verifySignature = (data, signature, secret) => {
  if (
    !data ||
    typeof data !== "object" ||
    !signature ||
    typeof signature !== "string" ||
    !secret
  ) {
    return false;
  }

  // Match Safepay SDK implementation:
  // HMAC-SHA512(JSON.stringify(request.body.data), webhookSecret)
  if (!/^[a-fA-F0-9]{128}$/.test(signature)) {
    return false;
  }

  const expected = crypto
    .createHmac("sha512", secret)
    .update(JSON.stringify(data), "utf8")
    .digest();

  const received = Buffer.from(signature, "hex");

  return (
    received.length === expected.length &&
    crypto.timingSafeEqual(expected, received)
  );
};

const receiveWebhook = async (event, signature) => {
  const secret = process.env.SAFEPAY_WEBHOOK_SECRET?.trim();

  if (!secret || secret === "YOUR_SANDBOX_WEBHOOK_SECRET") {
    throw createError("Safepay webhook secret is not configured.", 503);
  }

  if (
    !event ||
    typeof event !== "object" ||
    !event.type ||
    !event.token ||
    !event.data ||
    typeof event.data !== "object"
  ) {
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
      rawPayload: event,
    });

    console.log("Safepay webhook stored:", event.type);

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
