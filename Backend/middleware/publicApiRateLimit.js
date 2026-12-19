const { rateLimit } = require("express-rate-limit");

const appRateLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: (req) => {
    const appLimit = req.notifyApp?.requestsPerMinute || 60;
    const planLimit = req.subscriptionPlan?.requestsPerMinute || 60;

    return Math.min(appLimit, planLimit);
  },

  keyGenerator: (req) => {
    return req.notifyApp._id.toString();
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    const appLimit = req.notifyApp?.requestsPerMinute || 60;
    const planLimit = req.subscriptionPlan?.requestsPerMinute || 60;
    const limit = Math.min(appLimit, planLimit);

    res.status(429).json({
      success: false,
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many API requests. Please try again later.",
      rateLimit: {
        limit,
        window: "1 minute",
        plan: req.subscriptionPlan?.key || "free",
      },
    });
  },
});

module.exports = {
  appRateLimiter,
};