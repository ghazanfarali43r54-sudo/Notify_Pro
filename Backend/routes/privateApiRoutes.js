const express = require("express");
const router = express.Router();

const apiKeyAuth = require("../middleware/apiKeyMiddleware");
const trackApiUsage = require("../middleware/apiUsageMiddleware");
const monthlyQuotaMiddleware = require(
  "../middleware/monthlyQuotaMiddleware"
);

const subscriptionContextMiddleware = require(
  "../middleware/subscriptionContextMiddleware"
);

const accountMonthlyQuotaMiddleware = require(
  "../middleware/accountMonthlyQuotaMiddleware"
);

const {
  appRateLimiter,
} = require("../middleware/publicApiRateLimit");

router.get(
  "/test",
  apiKeyAuth,
  trackApiUsage("private_api"),
  subscriptionContextMiddleware,
  appRateLimiter,
  monthlyQuotaMiddleware,
  accountMonthlyQuotaMiddleware,
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "API key authentication successful",

      application: {
        id: req.notifyApp._id,
        appId: req.notifyApp.appId,
        name: req.notifyApp.name,
        status: req.notifyApp.status,
      },

      quota: req.apiQuota,
      accountQuota: req.accountApiQuota,
    });
  }
);

module.exports = router;