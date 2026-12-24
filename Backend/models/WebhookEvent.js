const mongoose = require("mongoose");

const webhookEventSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ["safepay", "paddle"],
      required: true,
    },

    eventId: {
      type: String,
      required: true,
      trim: true,
    },

    eventType: {
      type: String,
      required: true,
      trim: true,
    },

    resourceId: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["received", "processing", "processed", "failed", "ignored"],
      default: "received",
    },

    signatureVerified: {
      type: Boolean,
      default: false,
    },

    processingAttempts: {
      type: Number,
      min: 0,
      default: 0,
    },

    processedAt: {
      type: Date,
      default: null,
    },

    lastError: {
      type: String,
      default: null,
    },
    rawPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true },
);

// The same provider event must never be processed twice.
webhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });

webhookEventSchema.index({ status: 1, createdAt: 1 });

module.exports = mongoose.model("WebhookEvent", webhookEventSchema);
