const mongoose = require("mongoose");

const invoiceItemSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true,
    },
    plan: {
      type: String,
      enum: ["free", "starter", "pro"],
      default: null,
    },
    quantity: {
      type: Number,
      min: 1,
      default: 1,
    },
    unitAmountMinor: {
      type: Number,
      min: 0,
      required: true,
    },
    amountMinor: {
      type: Number,
      min: 0,
      required: true,
    },
  },
  { _id: false }
);

const billingDetailsSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: "" },
    email: { type: String, trim: true, lowercase: true, default: "" },
    companyName: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "" },
    country: { type: String, trim: true, default: "" },
    postalCode: { type: String, trim: true, default: "" },
    taxId: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    subscription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subscription",
      default: null,
    },

    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },

    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    status: {
      type: String,
      enum: [
        "draft",
        "open",
        "paid",
        "overdue",
        "void",
        "refunded",
      ],
      default: "draft",
    },

    currency: {
      type: String,
      uppercase: true,
      trim: true,
      match: /^[A-Z]{3}$/,
      required: true,
    },

    subtotalMinor: {
      type: Number,
      min: 0,
      required: true,
    },

    taxMinor: {
      type: Number,
      min: 0,
      default: 0,
    },

    totalMinor: {
      type: Number,
      min: 0,
      required: true,
    },

    amountPaidMinor: {
      type: Number,
      min: 0,
      default: 0,
    },

    items: {
      type: [invoiceItemSchema],
      default: [],
    },

    billingDetails: {
      type: billingDetailsSchema,
      default: () => ({}),
    },

    periodStart: {
      type: Date,
      default: null,
    },

    periodEnd: {
      type: Date,
      default: null,
    },

    issuedAt: {
      type: Date,
      default: null,
    },

    dueAt: {
      type: Date,
      default: null,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    pdfUrl: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

invoiceSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Invoice", invoiceSchema);
