const mongoose = require("mongoose");

const pendingPlanSchema = new mongoose.Schema(
  {
    plan: {
      type: String,
      enum: ["free", "starter", "pro"],
      required: true,
    },
    amountMinor: {
      type: Number,
      min: 0,
      required: true,
    },
    currency: {
      type: String,
      uppercase: true,
      trim: true,
      match: /^[A-Z]{3}$/,
      required: true,
    },
    billingInterval: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },
    changeType: {
      type: String,
      enum: ["upgrade", "downgrade"],
      required: true,
    },
    effectiveAt: {
      type: Date,
      required: true,
    },
  },
  { _id: false }
);

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
     
    },

    plan: {
      type: String,
      enum: ["free", "starter", "pro"],
      required: true,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "active",
        "past_due",
        "cancelled",
        "expired",
      ],
      default: "pending",
      required: true,
    },

    isCurrent: {
      type: Boolean,
      default: false,
    },

    billingInterval: {
      type: String,
      enum: ["monthly", "yearly"],
      default: "monthly",
    },

    amountMinor: {
      type: Number,
      min: 0,
      default: 0,
    },

    currency: {
      type: String,
      uppercase: true,
      trim: true,
      match: /^[A-Z]{3}$/,
      default: "USD",
    },

    provider: {
      type: String,
      enum: ["safepay", "paddle"],
      default: undefined,
    },

    providerCustomerId: {
      type: String,
      trim: true,
      default: null,
    },

    providerSubscriptionId: {
      type: String,
      trim: true,
      default: null,
    },

    currentPeriodStart: {
      type: Date,
      default: null,
    },

    currentPeriodEnd: {
      type: Date,
      default: null,
    },

    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    endedAt: {
      type: Date,
      default: null,
    },

    pendingPlan: {
      type: pendingPlanSchema,
      default: null,
    },

    lastPaymentAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// An account can have only one current subscription.
subscriptionSchema.index(
  { userId: 1 },
  {
    unique: true,
    partialFilterExpression: { isCurrent: true },
  }
);

subscriptionSchema.index({ userId: 1, createdAt: -1 });
subscriptionSchema.index(
  { provider: 1, providerSubscriptionId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      providerSubscriptionId: { $type: "string" },
    },
  }
);

module.exports = mongoose.model("Subscription", subscriptionSchema);
