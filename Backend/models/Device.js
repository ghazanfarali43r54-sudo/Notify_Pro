const mongoose = require("mongoose");

const deviceSchema = new mongoose.Schema(
  {
    // Application reference
    app: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "App",
      required: true,
      index: true,
    },

    // Subscriber reference
    subscriber: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscriber",
      required: true,
      index: true,
    },

    // Unique SDK-generated device identifier
    deviceId: {
      type: String,
      required: true,
      trim: true,
    },

    // Platform information
    platform: {
      type: String,
      enum: ["web", "android", "ios"],
      required: true,
    },

    browser: {
      type: String,
      default: "",
    },

    // Browser Push API subscription
    pushSubscription: {
      endpoint: {
        type: String,
        default: undefined,
      },

      keys: {
        p256dh: {
          type: String,
          default: "",
        },

        auth: {
          type: String,
          default: "",
        },
      },

      expirationTime: {
        type: Number,
        default: null,
      },
    },

    // Device status
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },

    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One device ID per application
deviceSchema.index({ app: 1, deviceId: 1 }, { unique: true });

// Prevent the same push endpoint being registered twice
deviceSchema.index(
  { app: 1, "pushSubscription.endpoint": 1 },
  {
    unique: true,
    partialFilterExpression: {
      "pushSubscription.endpoint": { $type: "string" },
    },
  }
);

// Efficient subscriber device lookup
deviceSchema.index({ subscriber: 1, status: 1 });

const Device = mongoose.model("Device", deviceSchema);

module.exports = Device;
