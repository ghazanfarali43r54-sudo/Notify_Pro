
const App = require("../models/App");

const publicAppAuth = async (req, res, next) => {
  try {
    const appId = req.headers["x-notify-app-id"];
    const origin = req.headers.origin;

    if (!appId) {
      return res.status(400).json({
        success: false,
        message: "Application ID is required",
      });
    }

    if (!origin) {
      return res.status(403).json({
        success: false,
        message: "Website origin is required",
      });
    }

    const app = await App.findOne({ appId });

    if (!app) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    if (app.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "This application is suspended",
      });
    }

    let requestOrigin;
    let registeredOrigin;

    try {
      requestOrigin = new URL(origin).origin;
      registeredOrigin = new URL(app.websiteUrl).origin;
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid website origin",
      });
    }

    if (requestOrigin !== registeredOrigin) {
      return res.status(403).json({
        success: false,
        message: "This website is not authorized for this application",
      });
    }

    req.notifyApp = app;
    next();
  } catch (error) {
    console.error("Public App Authentication Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Application authentication failed",
    });
  }
};

module.exports = {
  publicAppAuth,
};
