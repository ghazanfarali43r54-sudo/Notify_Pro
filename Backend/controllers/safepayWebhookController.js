
const { receiveWebhook } = require("../services/safepayWebhookService");

const receiveSafepayWebhook = async (req, res) => {
  try {
    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).send("Invalid webhook body.");
    }

    let event;

    try {
      event = JSON.parse(req.body.toString("utf8"));
    } catch {
      return res.status(400).send("Invalid JSON payload.");
    }

    const signature = req.headers["x-sfpy-signature"];

    const result = await receiveWebhook(event, signature);

    return res.status(200).json({
      success: true,
      message: result.duplicate
        ? "Duplicate webhook received."
        : "Webhook received.",
      data: result,
    });
  } catch (error) {
    console.error("Safepay webhook error:", error.message);

    return res
      .status(error.statusCode || 500)
      .send(error.message || "Webhook processing failed.");
  }
};

module.exports = {
  receiveSafepayWebhook,
};
