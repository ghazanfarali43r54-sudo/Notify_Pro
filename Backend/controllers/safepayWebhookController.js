
const crypto = require("crypto");
const WebhookEvent = require("../models/WebhookEvent");

const receiveSafepayWebhook = async (req, res) => {
  try {
    const secret = process.env.SAFEPAY_WEBHOOK_SECRET;
    const signature = req.headers["x-sfpy-signature"];
    const rawBody = req.body;

    // Check webhook configuration
    if (!secret) {
      console.error("Safepay webhook secret is missing.");
      return res.status(503).send("Webhook is not configured.");
    }

    // Ensure original raw request body is available
    if (!Buffer.isBuffer(rawBody)) {
      return res.status(400).send("Invalid webhook body.");
    }

    // Check signature header
    if (!signature) {
      return res.status(401).send("Missing signature.");
    }

    // Verify HMAC-SHA256 signature
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    const receivedSignature = signature
      .replace(/^sha256=/i, "")
      .trim()
      .toLowerCase();

    if (!/^[a-f0-9]{64}$/.test(receivedSignature)) {
      return res.status(401).send("Invalid signature.");
    }

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(receivedSignature, "hex");

    if (!crypto.timingSafeEqual(expectedBuffer, receivedBuffer)) {
      return res.status(401).send("Invalid signature.");
    }

    // Parse verified webhook payload
    let event;

    try {
      event = JSON.parse(rawBody.toString("utf8"));
    } catch {
      return res.status(400).send("Invalid JSON payload.");
    }

    // Validate event structure
    if (!event.token || !event.type || !event.data) {
      return res.status(400).send("Invalid event structure.");
    }

    // Store verified event
    try {
      await WebhookEvent.create({
        provider: "safepay",
        eventId: event.token,
        eventType: event.type,
        resourceId: event.data.id || null,
        status: "received",
        signatureVerified: true,
        processingAttempts: 0,
        rawPayload: event,
      });
    } catch (error) {
      // Ignore duplicate webhook events
      if (error.code === 11000) {
        return res.status(200).send("Duplicate event received.");
      }

      throw error;
    }

    console.log("Safepay webhook stored:", event.type);

    return res.status(200).send("Webhook received.");
  } catch (error) {
    console.error("Safepay webhook error:", error.message);
    return res.status(500).send("Webhook processing failed.");
  }
};

module.exports = {
  receiveSafepayWebhook,
};
