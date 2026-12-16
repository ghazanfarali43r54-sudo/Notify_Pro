const App = require("../models/App");

// Normalize an origin so paths and trailing slashes do not affect comparison.
const normalizeOrigin = (value) => {
  try {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
};

// Dashboard origins configured through environment variables.
const dashboardOrigins = (process.env.DASHBOARD_ORIGINS || "")
  .split(",")
  .map((origin) => normalizeOrigin(origin.trim()))
  .filter(Boolean);

const corsOptions = {
  origin: async (origin, callback) => {
    try {
      // Allow requests without an Origin header (Postman/server-to-server).
      if (!origin) {
        return callback(null, true);
      }

      const requestOrigin = normalizeOrigin(origin);

      if (!requestOrigin) {
        return callback(null, false);
      }

      // Allow configured dashboard origins.
      if (dashboardOrigins.includes(requestOrigin)) {
        return callback(null, true);
      }

      // Allow origins belonging to active web applications only.
      const activeWebApps = await App.find({
        status: "active",
        platforms: "web",
      })
        .select("websiteUrl")
        .lean();

      const isRegisteredOrigin = activeWebApps.some((app) => {
        return normalizeOrigin(app.websiteUrl) === requestOrigin;
      });

      return callback(null, isRegisteredOrigin);
    } catch (error) {
      console.error("CORS Origin Check Error:", error.message);
      return callback(error);
    }
  },

  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],

  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "x-notify-app-id",
    "x-api-key",
  ],

  optionsSuccessStatus: 204,
  maxAge: 600,
};

module.exports = corsOptions;
