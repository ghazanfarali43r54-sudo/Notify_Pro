const App = require("../models/App");
const User = require("../models/User");
const Subscription = require("../models/Subscription");
const AccountMonthlyApiUsage = require("../models/AccountMonthlyApiUsage");

const { PLANS, getPlan } = require("../config/subscriptionPlans");

const PLAN_RANK = {
  free: 0,
  starter: 1,
  pro: 2,
};

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const getCurrentPeriod = () => {
  const now = new Date();

  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(
    2,
    "0",
  )}`;
};

const getNextMonthReset = () => {
  const now = new Date();

  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
};

const addOneMonth = (date) => {
  const result = new Date(date);
  const day = result.getUTCDate();

  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + 1);

  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();

  result.setUTCDate(Math.min(day, lastDay));

  return result;
};

// Creates a current Subscription record for older accounts
// that only have User.subscription.
const ensureCurrentSubscription = async (userId) => {
  const user = await User.findById(userId).select(
    "name email subscription createdAt",
  );

  if (!user) {
    throw createError("User not found", 404);
  }

  let current = await Subscription.findOne({
    userId,
    isCurrent: true,
  });

  if (current) {
    return { user, subscription: current };
  }

  const legacy = user.subscription || {};
  const legacyPlan = getPlan(legacy.plan || "free");
  const startedAt = legacy.startedAt || user.createdAt || new Date();

  let status = legacy.status || "active";

  if (
    !["pending", "active", "past_due", "cancelled", "expired"].includes(status)
  ) {
    status = "active";
  }

  // Expired legacy subscriptions must not retain paid access.
  let planKey = legacyPlan.key;

  if (status === "expired" || status === "pending") {
    planKey = "free";
    status = "active";
  }

  const plan = getPlan(planKey);

  let periodEnd = legacy.renewalDate || null;

  if (planKey !== "free" && !periodEnd) {
    periodEnd = addOneMonth(startedAt);
  }

  try {
    current = await Subscription.create({
      userId,
      plan: planKey,
      status,
      isCurrent: true,
      billingInterval: "monthly",
      amountMinor: plan.price.amountMinor,
      currency: plan.price.currency,
      currentPeriodStart: startedAt,
      currentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: status === "cancelled",
      cancelledAt: status === "cancelled" ? new Date() : null,
    });
  } catch (error) {
    // Another request may have created the current record first.
    if (error.code !== 11000) {
      throw error;
    }

    current = await Subscription.findOne({
      userId,
      isCurrent: true,
    });

    if (!current) {
      throw error;
    }
  }

  return { user, subscription: current };
};

const getSubscription = async (userId) => {
  const user = await User.findById(userId).select(
    "name email subscription createdAt",
  );

  if (!user) {
    throw createError("User not found", 404);
  }

  const currentRecord = await Subscription.findOne({
    userId,
    isCurrent: true,
  }).lean();

  const planKey = user.subscription?.plan || "free";
  const plan = getPlan(planKey);
  const period = getCurrentPeriod();

  const [usage, applicationCount] = await Promise.all([
    AccountMonthlyApiUsage.findOne({
      user: userId,
      period,
    }).lean(),

    App.countDocuments({ userId }),
  ]);

  const used = usage?.used || 0;
  const remaining = Math.max(0, plan.monthlyRequests - used);
  const percentage = Math.round((used / plan.monthlyRequests) * 100);

  return {
    subscription: {
      plan: plan.key,
      name: plan.name,
      status: user.subscription?.status || "active",
      startedAt: user.subscription?.startedAt || user.createdAt,
      renewalDate: user.subscription?.renewalDate || null,
      billingInterval: currentRecord?.billingInterval || "monthly",
      cancelAtPeriodEnd: currentRecord?.cancelAtPeriodEnd || false,
      pendingPlan: currentRecord?.pendingPlan || null,
    },

    limits: {
      monthlyRequests: plan.monthlyRequests,
      requestsPerMinute: plan.requestsPerMinute,
      maxApplications: plan.maxApplications,
      warningThreshold: plan.warningThreshold,
      analytics: plan.analytics,
    },

    usage: {
      period,
      used,
      remaining,
      percentage,
      warning: percentage >= plan.warningThreshold,
      resetAt: getNextMonthReset(),
    },

    applications: {
      current: applicationCount,
      limit: plan.maxApplications,
      remaining: Math.max(0, plan.maxApplications - applicationCount),
    },

    availablePlans: Object.values(PLANS),
  };
};

// Upgrade requests must go through verified payment checkout.
// This endpoint deliberately does not activate a paid plan.
const requestPlanChange = async (userId, targetPlanKey) => {
  const targetPlan = PLANS[targetPlanKey];

  if (!targetPlan) {
    throw createError("Invalid subscription plan.");
  }

  const { user, subscription } = await ensureCurrentSubscription(userId);

  if (subscription.status === "past_due" || subscription.status === "expired") {
    throw createError(
      "Resolve your current subscription status before changing plans.",
      409,
    );
  }

  if (subscription.cancelAtPeriodEnd) {
    throw createError(
      "Reactivate your subscription before changing plans.",
      409,
    );
  }

  if (targetPlanKey === subscription.plan) {
    throw createError("You are already on this plan.");
  }

  const currentRank = PLAN_RANK[subscription.plan];
  const targetRank = PLAN_RANK[targetPlanKey];

  if (targetRank > currentRank) {
    return {
      action: "payment_required",
      message:
        "Upgrade requires a verified payment. Checkout integration is not enabled yet.",
      currentPlan: subscription.plan,
      requestedPlan: targetPlanKey,
      amountMinor: targetPlan.price.amountMinor,
      currency: targetPlan.price.currency,
    };
  }

  if (targetRank === currentRank) {
    throw createError("This plan change is not valid.");
  }

  const effectiveAt =
    subscription.currentPeriodEnd ||
    user.subscription?.renewalDate ||
    addOneMonth(
      subscription.currentPeriodStart ||
        user.subscription?.startedAt ||
        user.createdAt,
    );

  subscription.pendingPlan = {
    plan: targetPlanKey,
    amountMinor: targetPlan.price.amountMinor,
    currency: targetPlan.price.currency,
    billingInterval: subscription.billingInterval || "monthly",
    changeType: "downgrade",
    effectiveAt,
  };
  subscription.currentPeriodEnd = effectiveAt;
  await subscription.save();

  return {
    action: "downgrade_scheduled",
    message: "Your plan downgrade has been scheduled.",
    currentPlan: subscription.plan,
    requestedPlan: targetPlanKey,
    effectiveAt,
  };
};

const cancelSubscription = async (userId) => {
  const { user, subscription } = await ensureCurrentSubscription(userId);

  if (subscription.plan === "free") {
    throw createError("Your account is already on the Free plan.");
  }

  if (subscription.status === "past_due") {
    throw createError("Resolve your overdue payment before cancelling.", 409);
  }

  if (subscription.cancelAtPeriodEnd) {
    throw createError("Cancellation is already scheduled.");
  }

  const effectiveAt =
    subscription.currentPeriodEnd ||
    user.subscription?.renewalDate ||
    addOneMonth(
      subscription.currentPeriodStart ||
        user.subscription?.startedAt ||
        user.createdAt,
    );

  subscription.cancelAtPeriodEnd = true;
  subscription.cancelledAt = new Date();
  subscription.currentPeriodEnd = effectiveAt;
  subscription.pendingPlan = null;

  await subscription.save();

  await User.findByIdAndUpdate(userId, {
    $set: {
      "subscription.status": "cancelled",
      "subscription.renewalDate": effectiveAt,
    },
  });

  return {
    message: "Subscription cancellation has been scheduled.",
    plan: subscription.plan,
    accessUntil: effectiveAt,
  };
};

const reactivateSubscription = async (userId) => {
  const { user, subscription } = await ensureCurrentSubscription(userId);

  if (!subscription.cancelAtPeriodEnd || subscription.status !== "cancelled") {
    throw createError("There is no scheduled cancellation to reactivate.", 409);
  }

  if (
    subscription.currentPeriodEnd &&
    subscription.currentPeriodEnd <= new Date()
  ) {
    throw createError(
      "The subscription period has already ended. Please choose a plan again.",
      409,
    );
  }

  subscription.cancelAtPeriodEnd = false;
  subscription.cancelledAt = null;
  subscription.status = "active";

  await subscription.save();

  await User.findByIdAndUpdate(userId, {
    $set: {
      "subscription.status": "active",
      "subscription.renewalDate": subscription.currentPeriodEnd,
    },
  });

  return {
    message: "Your subscription cancellation has been reversed.",
    plan: subscription.plan,
    renewalDate: subscription.currentPeriodEnd,
  };
};

const assertDevToolsEnabled = () => {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ENABLE_DEV_SUBSCRIPTION_TOOLS !== "true"
  ) {
    throw createError("Development tools are disabled.", 404);
  }
};

const devActivatePlan = async (userId, planKey, durationDays = 30) => {
  assertDevToolsEnabled();

  if (!["starter", "pro"].includes(planKey)) {
    throw createError("Only Starter and Pro can be activated for testing.");
  }

  if (
    !Number.isInteger(durationDays) ||
    durationDays < 1 ||
    durationDays > 30
  ) {
    throw createError("durationDays must be between 1 and 30.");
  }

  const { user, subscription } = await ensureCurrentSubscription(userId);

  const plan = getPlan(planKey);
  const now = new Date();
  const periodEnd = new Date(
    now.getTime() + durationDays * 24 * 60 * 60 * 1000,
  );

  subscription.plan = planKey;
  subscription.status = "active";
  subscription.isCurrent = true;
  subscription.billingInterval = "monthly";
  subscription.amountMinor = plan.price.amountMinor;
  subscription.currency = plan.price.currency;
  subscription.currentPeriodStart = now;
  subscription.currentPeriodEnd = periodEnd;
  subscription.cancelAtPeriodEnd = false;
  subscription.cancelledAt = null;
  subscription.endedAt = null;
  subscription.pendingPlan = null;

  await subscription.save();

  user.subscription.plan = planKey;
  user.subscription.status = "active";
  user.subscription.startedAt = now;
  user.subscription.renewalDate = periodEnd;

  await user.save();

  return {
    message: "Development subscription activated successfully.",
    plan: planKey,
    status: "active",
    amountMinor: plan.price.amountMinor,
    currency: plan.price.currency,
    currentPeriodStart: now,
    currentPeriodEnd: periodEnd,
    developmentOnly: true,
  };
};

const devFastForward = async (userId) => {
  assertDevToolsEnabled();

  const subscription = await Subscription.findOne({
    userId,
    isCurrent: true,
  });

  if (!subscription) {
    throw createError("No current subscription found.", 404);
  }

  const hasScheduledCancellation = subscription.cancelAtPeriodEnd === true;

  const hasScheduledDowngrade =
    subscription.pendingPlan?.changeType === "downgrade";

  if (!hasScheduledCancellation && !hasScheduledDowngrade) {
    throw createError(
      "Schedule a cancellation or downgrade before fast-forwarding.",
    );
  }

  const pastDate = new Date(Date.now() - 2000);

  subscription.currentPeriodEnd = pastDate;

  if (hasScheduledDowngrade) {
    subscription.pendingPlan.effectiveAt = pastDate;
  }

  await subscription.save();

  await User.findByIdAndUpdate(userId, {
    $set: {
      "subscription.renewalDate": pastDate,
    },
  });

  return {
    message: "Subscription schedule moved to the past for testing.",
    scheduledCancellation: hasScheduledCancellation,
    scheduledDowngrade: hasScheduledDowngrade,
    effectiveAt: pastDate,
  };
};

const activateTestPlan = async (userId, planKey) => {
  if (process.env.NODE_ENV !== "development") {
    throw createError("Not found", 404);
  }

  if (!["starter", "pro"].includes(planKey)) {
    throw createError("Development test plan must be starter or pro.");
  }

  const { user, subscription } = await ensureCurrentSubscription(userId);

  const plan = getPlan(planKey);
  const now = new Date();
  const renewalDate = addOneMonth(now);

  subscription.plan = planKey;
  subscription.status = "active";
  subscription.amountMinor = plan.price.amountMinor;
  subscription.currency = plan.price.currency;
  subscription.billingInterval = "monthly";
  subscription.currentPeriodStart = now;
  subscription.currentPeriodEnd = renewalDate;
  subscription.cancelAtPeriodEnd = false;
  subscription.cancelledAt = null;
  subscription.endedAt = null;
  subscription.pendingPlan = null;

  await subscription.save();

  user.subscription.plan = planKey;
  user.subscription.status = "active";
  user.subscription.startedAt = now;
  user.subscription.renewalDate = renewalDate;

  await user.save();

  return {
    message: "Development test subscription activated.",
    plan: planKey,
    status: "active",
    renewalDate,
  };
};

module.exports = {
  getSubscription,
  ensureCurrentSubscription,
  requestPlanChange,
  cancelSubscription,
  reactivateSubscription,
  devActivatePlan,
  devFastForward,
  activateTestPlan,
};
