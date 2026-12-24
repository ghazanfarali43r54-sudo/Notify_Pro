
const asyncHandler = require("../utils/asyncHandler");
const subscriptionService = require(
  "../services/subscriptionService"
);
const {
  processDueSubscriptions,
} = require("../services/subscriptionSchedulerService");
const safepayCheckoutService = require(
  "../services/safepayCheckoutService"
);

const activateTestPlan = asyncHandler(async (req, res) => {
  const result = await subscriptionService.activateTestPlan(
    req.user._id,
    req.body.plan
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});


const getMySubscription = asyncHandler(async (req, res) => {
  const data = await subscriptionService.getSubscription(
    req.user._id
  );

  res.status(200).json({
    success: true,
    data,
  });
});

const requestPlanChange = asyncHandler(async (req, res) => {
  const result = await subscriptionService.requestPlanChange(
    req.user._id,
    req.body.plan
  );

  res.status(
    result.action === "payment_required" ? 202 : 200
  ).json({
    success: true,
    data: result,
  });
});

const cancelMySubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.cancelSubscription(
    req.user._id
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

const reactivateMySubscription = asyncHandler(async (req, res) => {
  const result = await subscriptionService.reactivateSubscription(
    req.user._id
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

const devActivateMyPlan = asyncHandler(async (req, res) => {
  const result = await subscriptionService.devActivatePlan(
    req.user._id,
    req.body.plan,
    req.body.durationDays ?? 30
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

const devFastForwardMySubscription = asyncHandler(
  async (req, res) => {
    const result = await subscriptionService.devFastForward(
      req.user._id
    );

    await processDueSubscriptions();

    res.status(200).json({
      success: true,
      data: result,
    });
  }
);

const createRecurringCheckout = asyncHandler(
  async (req, res) => {
    const result =
      await safepayCheckoutService.createRecurringCheckout(
        req.user._id,
        req.body.planKey
      );

    res.status(201).json({
      success: true,
      data: result,
    });
  }
);
module.exports = {
  getMySubscription,
  requestPlanChange,
  cancelMySubscription,
  reactivateMySubscription,
  devActivateMyPlan,
  devFastForwardMySubscription,
  activateTestPlan,
  createRecurringCheckout,
};
