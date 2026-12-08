
const crypto = require("crypto");
const App = require("../models/App");

const apiKeyAuth = async (req, res, next) => {
  try {
    // Read API key from request header
    const apiKey = req.headers["x-api-key"];

    if (!apiKey) {
      return res.status(401).json({
        success: false,
        message: "API key is required",
      });
    }

    // Validate API key format
    if (
      typeof apiKey !== "string" ||
      !apiKey.startsWith("np_live_")
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid API key",
      });
    }

    // Hash the received API key
    const apiKeyHash = crypto
      .createHash("sha256") //SHA-256 stands for Secure Hash Algorithm.
      .update(apiKey)
      .digest("hex");

    // Find application using the hashed key
    const app = await App.findOne({ apiKeyHash })
      .select("+apiKeyHash");

    if (!app) {
      return res.status(401).json({
        success: false,
        message: "Invalid API key",
      });
    }

    // Check application status
    if (app.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "This application is suspended",
      });
    }

    // Attach authenticated application
    req.notifyApp = app;

    next();
  } catch (error) {
    console.error("API Key Authentication Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "API authentication failed",
    });
  }
};

module.exports = apiKeyAuth;
