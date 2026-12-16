const { rateLimit } = require("express-rate-limit");

const subscriberRegisterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many subscriber registration attempts. Please try again after 15 minutes.",
  },
});

const subscriberUnsubscribeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many unsubscribe attempts. Please try again after 15 minutes.",
  },
});

const deviceRegisterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many device registration attempts. Please try again after 15 minutes.",
  },
});

module.exports = {
  subscriberRegisterLimiter,
  subscriberUnsubscribeLimiter,
  deviceRegisterLimiter,
};
