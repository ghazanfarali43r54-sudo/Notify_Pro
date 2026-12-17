//Ye model har campaign-device delivery ka separate record save karega.
const mongoose = require("mongoose");

const campaignDeliverySchema = new mongoose.Schema(
  {
    campaign: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
      index: true,
    },
    app: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "App",
      required: true,
      index: true,
    },
    device: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Device",
      required: true,
    },
    subscriber: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscriber",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "retrying", "sent", "failed"],
      default: "pending",
      index: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
      min: 1,
    },
    nextAttemptAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
    lastAttemptAt: {
      type: Date,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    lastError: {
      type: String,
      default: "",
    },
    providerStatusCode: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);

campaignDeliverySchema.index(
  { campaign: 1, device: 1 },
  { unique: true }
);

campaignDeliverySchema.index({
  status: 1,
  nextAttemptAt: 1,
  lockedUntil: 1,
});

campaignDeliverySchema.index({
  campaign: 1,
  status: 1,
});

module.exports = mongoose.model("CampaignDelivery", campaignDeliverySchema);
