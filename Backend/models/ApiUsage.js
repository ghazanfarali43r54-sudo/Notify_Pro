
const mongoose = require("mongoose");

const apiUsageSchema = new mongoose.Schema(
  {
    app: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "App",
      required: true,
      index: true,
    },

    source: {
      type: String,
      enum: ["private_api", "public_sdk"],
      required: true,
    },

    method: {
      type: String,
      required: true,
    },

    endpoint: {
      type: String,
      required: true,
      maxlength: 300,
    },

    statusCode: {
      type: Number,
      required: true,
    },

    responseTimeMs: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

apiUsageSchema.index({ app: 1, createdAt: -1 });
apiUsageSchema.index({ app: 1, statusCode: 1, createdAt: -1 });

module.exports = mongoose.model("ApiUsage", apiUsageSchema);
  