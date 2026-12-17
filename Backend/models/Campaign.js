const mongoose = require("mongoose");

const campaignSchema = new mongoose.Schema(
  {
    // Application associated with this campaign
    app: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "App",
      required: true,
      index: true,
    },

    // Customer who created this campaign
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Internal campaign name
    name: {
      type: String,
      required: [true, "Campaign name is required"],
      trim: true,
    },

    // Notification content
    title: {
      type: String,
      trim: true,
      default: "",
    },

    message: {
      type: String,
      required: [true, "Message is required"],
      trim: true,
    },

    imageUrl: {
      type: String,
      default: "",
    },

    clickUrl: {
      type: String,
      default: "",
    },

    // Notification delivery channels
    channels: {
      type: [
        {
          type: String,
          enum: ["web_push", "email", "sms"],
        },
      ],
      required: true,
      validate: {
        validator: (channels) => Array.isArray(channels) && channels.length > 0,
        message: "At least one delivery channel is required",
      },
    },

    // Audience targeting
    audience: {
      type: {
        type: String,
        enum: ["all", "tags", "selected"],
        default: "all",
      },

      tags: {
        type: Map,
        of: String,
        default: {},
      },

      subscriberIds: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Subscriber",
        },
      ],
    },

    // Campaign status
    status: {
      type: String,
      enum: [
        "draft",
        "scheduled",
        "queued",
        "processing",
        "completed",
        "failed",
        "cancelled",
      ],
      default: "draft",
      index: true,
    },

    // Scheduling information
    scheduledAt: {
      type: Date,
      default: null,
    },

    timezone: {
      type: String,
      default: "UTC",
    },

    startedAt: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    // Delivery statistics
    statistics: {
      targeted: {
        type: Number,
        default: 0,
        min: 0,
      },

      sent: {
        type: Number,
        default: 0,
        min: 0,
      },

      delivered: {
        type: Number,
        default: 0,
        min: 0,
      },

      failed: {
        type: Number,
        default: 0,
        min: 0,
      },

      clicked: {
        type: Number,
        default: 0,
        min: 0,
      },

      opened: {
        type: Number,
        default: 0,
        min: 0,
      },

      retrying: {
        type: Number,
        default: 0,
        min: 0,
      },

      retried: {
        type: Number,
        default: 0,
        min: 0,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Efficient application campaign queries
campaignSchema.index({
  app: 1,
  createdAt: -1,
});

// Efficient scheduled campaign queries
campaignSchema.index({
  status: 1,
  scheduledAt: 1,
  app: 1,
});

const Campaign = mongoose.model("Campaign", campaignSchema);

module.exports = Campaign;
