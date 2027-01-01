const mongoose = require("mongoose");
const bcrypt = require("../node_modules/bcryptjs/umd");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: false,
      minlength: 8,
      select: false,
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    authProvider: {
      type: String,
      enum: ["local", "google", "both"],
      default: "local",
    },

    companyName: {
      type: String,
      trim: true,
      default: "",
    },
    preferences: {
      notifications: {
        emailNotifications: {
          type: Boolean,
          default: true,
        },

        campaignUpdates: {
          type: Boolean,
          default: true,
        },

        productUpdates: {
          type: Boolean,
          default: false,
        },
      },

      timezone: {
        type: String,
        default: "Asia/Karachi",
        trim: true,
      },

      dateFormat: {
        type: String,
        enum: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"],
        default: "DD/MM/YYYY",
      },
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },

    subscription: {
      plan: {
        type: String,
        enum: ["free", "starter", "pro"],
        default: "free",
      },

      status: {
        type: String,
        enum: ["pending", "active", "past_due", "cancelled", "expired"],
        default: "active",
      },

      startedAt: {
        type: Date,
        default: Date.now,
      },

      renewalDate: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  },
);

// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password") || !this.password) return;

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare entered password with hashed password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = User;
