const mongoose = require("mongoose");
const crypto = require("crypto");

const appSchema = new mongoose.Schema(
  {
    // Application owner
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // Basic application information
    name: {
      type: String,
      required: [true, "Application name is required"],
      trim: true,
    },

    appId: {
      type: String,
      unique: true,
      required: true,
      default: () => crypto.randomUUID(),
      immutable: true,
    },

    websiteUrl: {
      type: String,
      required: [true, "Website URL is required"],
      trim: true,
    },

    // Supported platforms
    platforms: {
      type: [
        {
          type: String,
          enum: ["web", "android", "ios"],
        },
      ],
      default: ["web"],
    },

    // API credentials
    apiKeyHash: {
      type: String,
      required: true,
      select: false,
    },

    apiKeyPrefix: {
      type: String,
      required: true,
    },

    // Web Push configuration
    vapidPublicKey: {
      type: String,
      default: "",
    },

    vapidPrivateKeyEncrypted: {
      type: String,
      default: "",
      select: false,
    },
    // API usage limits
    monthlyQuota: {
      type: Number,
      default: 10000,
      min: 1,
      max: 10000000,
    },

    requestsPerMinute: {
      type: Number,
      default: 60,
      min: 1,
      max: 100000,
    },

    quotaWarningThreshold: {
      type: Number,
      default: 80,
      min: 1,
      max: 100,
    },
    // Application status
    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

// Useful for retrieving a customer's applications
appSchema.index({ userId: 1, createdAt: -1 });

const App = mongoose.model("App", appSchema);

module.exports = App;
