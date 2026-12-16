
const express = require("express");
const router = express.Router();

const {
  registerSubscriber,
  getAppSubscribers,
  updateSubscriber,
  unsubscribeSubscriber,
} = require("../controllers/subscriberController");

const { protect } = require("../middleware/authMiddleware");

const {
  publicAppAuth,
} = require("../middleware/publicAppMiddleware");

const {
  subscriberRegisterLimiter,
  subscriberUnsubscribeLimiter,
} = require("../middleware/publicApiRateLimit");

const {
  validateRegisterSubscriber,
  validateAppId,
  validateSubscriberParams,
  validateUpdateSubscriber,
  validateUnsubscribeSubscriber,
} = require("../validators/subscriberValidator");

// Public website routes
router.post(
  "/register",
  subscriberRegisterLimiter,
  publicAppAuth,
  validateRegisterSubscriber,
  registerSubscriber
);

router.post(
  "/unsubscribe",
  subscriberUnsubscribeLimiter,
  publicAppAuth,
  validateUnsubscribeSubscriber,
  unsubscribeSubscriber
);

// Authenticated customer routes
router.get(
  "/:appId",
  protect,
  validateAppId,
  getAppSubscribers
);

router.patch(
  "/:appId/:subscriberId",
  protect,
  validateSubscriberParams,
  validateUpdateSubscriber,
  updateSubscriber
);

module.exports = router;
