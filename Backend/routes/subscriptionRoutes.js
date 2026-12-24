const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getMySubscription,
  requestPlanChange,
  cancelMySubscription,
  reactivateMySubscription,
  devActivateMyPlan,
  devFastForwardMySubscription,
  activateTestPlan,
  createRecurringCheckout,
} = require("../controllers/subscriptionController");

router.use(protect);
router.post("/dev/activate-test-plan", activateTestPlan);
router.post("/checkout/recurring", createRecurringCheckout);

router.get("/", getMySubscription);

router.post("/change-plan", requestPlanChange);
router.post("/cancel", cancelMySubscription);
router.post("/reactivate", reactivateMySubscription);

// Development-only testing endpoints.
// Service-level environment checks also protect these routes.
router.post("/dev/activate", devActivateMyPlan);
router.post("/dev/fast-forward", devFastForwardMySubscription);

module.exports = router;
