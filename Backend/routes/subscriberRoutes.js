const express = require("express");
const router = express.Router();
const subscriptionContextMiddleware = require("../middleware/subscriptionContextMiddleware");

const accountMonthlyQuotaMiddleware = require("../middleware/accountMonthlyQuotaMiddleware");

const {
  registerSubscriber,
  getAppSubscribers,
  updateSubscriber,
  unsubscribeSubscriber,
} = require("../controllers/subscriberController");

const { protect } = require("../middleware/authMiddleware");

const { publicAppAuth } = require("../middleware/publicAppMiddleware");

const { appRateLimiter } = require("../middleware/publicApiRateLimit");

const monthlyQuotaMiddleware = require("../middleware/monthlyQuotaMiddleware");

const {
  validateRegisterSubscriber,
  validateAppId,
  validateSubscriberParams,
  validateUpdateSubscriber,
  validateUnsubscribeSubscriber,
} = require("../validators/subscriberValidator");

const trackApiUsage = require("../middleware/apiUsageMiddleware");

// Public subscriber registration
router.post(
  "/register",
  publicAppAuth,
  trackApiUsage("public_sdk"),
  subscriptionContextMiddleware,
  appRateLimiter,
  monthlyQuotaMiddleware,
  accountMonthlyQuotaMiddleware,
  validateRegisterSubscriber,
  registerSubscriber
);

// Public subscriber unsubscription
router.post(
  "/unsubscribe",
  publicAppAuth,
  trackApiUsage("public_sdk"),
  subscriptionContextMiddleware,
  appRateLimiter,
  monthlyQuotaMiddleware,
  accountMonthlyQuotaMiddleware,
  validateUnsubscribeSubscriber,
  unsubscribeSubscriber
);

// Authenticated customer routes
router.get("/:appId", protect, validateAppId, getAppSubscribers);

router.patch(
  "/:appId/:subscriberId",
  protect,
  validateSubscriberParams,
  validateUpdateSubscriber,
  updateSubscriber,
);

module.exports = router;
