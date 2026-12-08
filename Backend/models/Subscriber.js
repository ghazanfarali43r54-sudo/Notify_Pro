
const mongoose = require("mongoose");

const subscriberSchema = new mongoose.Schema(
  {
    // Application this subscriber belongs to
    app: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "App",
      required: true,
      index: true,
    },

    // Optional ID from the customer's own website
    externalId: {
      type: String,
      trim: true,
      default: null,
    },

    // Subscriber information
    name: {
      type: String,
      trim: true,
      default: "",
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
    },

    phone: {
      type: String,
      trim: true,
      default: null,
    },

    // Custom audience tags
    tags: {
      type: Map,
      of: String,
      default: {},
    },

    // Subscription status
    status: {
      type: String,
      enum: ["active", "unsubscribed"],
      default: "active",
    },

    // Notification consent information
    consent: {
      granted: {
        type: Boolean,
        default: false,
      },

      grantedAt: {
        type: Date,
        default: null,
      },

      source: {
        type: String,
        enum: ["web", "android", "ios", "dashboard", null],
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Efficient application audience queries
subscriberSchema.index({ app: 1, createdAt: -1 });

// Prevent duplicate external IDs within one application
subscriberSchema.index(
  { app: 1, externalId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      externalId: { $type: "string" },
    },
  }
);

const Subscriber = mongoose.model("Subscriber", subscriberSchema);

module.exports = Subscriber;
