const { rateLimit } = require("express-rate-limit");

const appRateLimiter = rateLimit({
  windowMs: 60 * 1000,

  limit: (req) => {
    return req.notifyApp?.requestsPerMinute || 60;
  },

  keyGenerator: (req) => {
    return req.notifyApp._id.toString();
  },

  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: (req, res) => {
    const limit = req.notifyApp?.requestsPerMinute || 60;

    res.status(429).json({
      success: false,
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many API requests. Please try again later.",
      rateLimit: {
        limit,
        window: "1 minute",
      },
    });
  },
});

module.exports = {
  appRateLimiter,
};