const mongoose = require("mongoose");

const monthlyApiUsageSchema = new mongoose.Schema(
  {
    app: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "App",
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

monthlyApiUsageSchema.index(
  { app: 1, period: 1 },
  { unique: true }
);

const MonthlyApiUsage = mongoose.model(
  "MonthlyApiUsage",
  monthlyApiUsageSchema
);

module.exports = MonthlyApiUsage;