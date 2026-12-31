
const crypto = require("crypto");

const Payment = require("../models/Payment");
const subscriptionService = require("./subscriptionService");
const { PLANS } = require("../config/subscriptionPlans");

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Always request a fresh token.
// Safepay token expiry is not assumed or hardcoded.
const getAuthToken = async () => {
  const host = process.env.SAFEPAY_HOST?.trim();
  const secret = process.env.SAFEPAY_SECRET_KEY?.trim();

  if (!host || !secret) {
    throw createError(
      "Safepay credentials are not configured.",
      503
    );
  }

  let response;

  try {
    response = await fetch(
      `${host.replace(/\/+$/, "")}/client/passport/v1/token`,
      {
        method: "POST",
        headers: {
          "X-SFPY-MERCHANT-SECRET": secret,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      }
    );
  } catch (error) {
    console.error("Safepay connection error:", error.message);

    throw createError(
      "Could not connect to Safepay.",
      502
    );
  }

  const responseText = await response.text();

  let result;

  try {
    result = JSON.parse(responseText);
  } catch {
    console.error("Safepay returned invalid JSON:", {
      httpStatus: response.status,
    });

    throw createError(
      "Safepay returned an invalid response.",
      502
    );
  }

  if (!response.ok) {
    console.error("Safepay authentication rejected:", {
      httpStatus: response.status,
      errors: result.status?.errors,
      message: result.status?.message,
    });

    throw createError(
      `Safepay authentication failed (HTTP ${response.status}).`,
      502
    );
  }

  const token = result.data;

  if (typeof token !== "string" || !token.trim()) {
    console.error("Safepay authentication token missing.");

    throw createError(
      "Safepay authentication response did not contain a token.",
      502
    );
  }

  console.log("Safepay fresh authentication token received.");

  return token;
};

const getSafepayPlanId = (planKey) => {
  const variableName =
    `SAFEPAY_PLAN_${planKey.toUpperCase()}_USD`;

  return process.env[variableName]?.trim();
};

const createRecurringCheckout = async (userId, planKey) => {
  if (!["starter", "pro"].includes(planKey)) {
    throw createError(
      "Only Starter and Pro can be purchased."
    );
  }

  const plan = PLANS[planKey];

  if (!plan) {
    throw createError("Selected subscription plan does not exist.");
  }

  const planId = getSafepayPlanId(planKey);

  if (!planId) {
    throw createError(
      `Safepay plan ID is missing for ${planKey}.`,
      503
    );
  }

  const { subscription } =
    await subscriptionService.ensureCurrentSubscription(userId);

  if (
    subscription.status === "past_due" ||
    subscription.status === "expired"
  ) {
    throw createError(
      "Resolve your current subscription status first.",
      409
    );
  }

  if (subscription.cancelAtPeriodEnd) {
    throw createError(
      "Reactivate your current subscription before upgrading.",
      409
    );
  }

  if (subscription.plan === planKey) {
    throw createError(
      "You are already on this plan.",
      409
    );
  }

  const rank = {
    free: 0,
    starter: 1,
    pro: 2,
  };

  if (rank[planKey] <= rank[subscription.plan]) {
    throw createError(
      "Checkout is only available for plan upgrades.",
      409
    );
  }

  const checkoutHost =
    process.env.SAFEPAY_CHECKOUT_HOST?.trim();

  const frontendUrl =
    process.env.FRONTEND_URL?.trim();

  const environment =
    process.env.SAFEPAY_ENV || "sandbox";

  if (!checkoutHost || !frontendUrl) {
    throw createError(
      "Safepay checkout configuration is incomplete.",
      503
    );
  }

  const reference = `np_${crypto.randomUUID()}`;

  // Create pending payment before checkout initialization.
  const payment = await Payment.create({
    userId,
    subscription: subscription._id,
    provider: "safepay",
    amountMinor: plan.price.amountMinor,
    currency: "USD",
    status: "pending",
    idempotencyKey: reference,
    checkoutSessionId: reference,
    description: `Notify-Pro ${plan.name} monthly subscription`,
    metadata: {
      reference,
      planKey,
      billingInterval: "monthly",
      paymentFlow: "recurring_subscription",
    },
  });

  try {
    const authToken = await getAuthToken();

    const checkoutUrl = new URL(
      "/checkout/auth/login",
      checkoutHost
    );

    checkoutUrl.searchParams.set("plan_id", planId);
    checkoutUrl.searchParams.set("auth_token", authToken);
    checkoutUrl.searchParams.set("env", environment);
    checkoutUrl.searchParams.set("reference", reference);

    checkoutUrl.searchParams.set(
      "redirect_url",
      `${frontendUrl}/billing/success`
    );

    checkoutUrl.searchParams.set(
      "cancel_url",
      `${frontendUrl}/billing/cancel`
    );

    console.log("Safepay checkout initialized:", {
      plan: planKey,
      environment,
      reference,
    });

    return {
      paymentId: payment._id,
      reference,
      plan: planKey,
      amountMinor: plan.price.amountMinor,
      currency: "USD",
      checkoutUrl: checkoutUrl.toString(),
      status: "pending",
    };
  } catch (error) {
    await Payment.findByIdAndUpdate(payment._id, {
      $set: {
        status: "failed",
        failureMessage:
          "Safepay checkout initialization failed.",
      },
    });

    throw error;
  }
};

module.exports = {
  createRecurringCheckout,
};
