const mongoose = require("mongoose");

const accountMonthlyApiUsageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    period: {
      type: String,
      required: true,
    },

    used: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

accountMonthlyApiUsageSchema.index(
  { user: 1, period: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "AccountMonthlyApiUsage",
  accountMonthlyApiUsageSchema
);