
const Subscription = require("../models/Subscription");
const User = require("../models/User");
const { getPlan } = require("../config/subscriptionPlans");

let schedulerInterval = null;
let isRunning = false;

const addOneMonth = (date) => {
  const result = new Date(date);
  const day = result.getUTCDate();

  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + 1);

  const lastDay = new Date(
    Date.UTC(
      result.getUTCFullYear(),
      result.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  result.setUTCDate(Math.min(day, lastDay));

  return result;
};

const processDueSubscriptions = async () => {
  if (isRunning) return;

  isRunning = true;

  try {
    const now = new Date();

    const dueSubscriptions = await Subscription.find({
      isCurrent: true,
      currentPeriodEnd: { $lte: now },
      $or: [
        { cancelAtPeriodEnd: true },
        {
          "pendingPlan.changeType": "downgrade",
          "pendingPlan.effectiveAt": { $lte: now },
        },
      ],
    })
      .sort({ currentPeriodEnd: 1 })
      .limit(50);

    for (const subscription of dueSubscriptions) {
      try {
        // Cancellation takes priority over a scheduled downgrade.
        if (subscription.cancelAtPeriodEnd) {
          const claimed = await Subscription.findOneAndUpdate(
            {
              _id: subscription._id,
              isCurrent: true,
              cancelAtPeriodEnd: true,
              currentPeriodEnd: { $lte: now },
            },
            {
              $set: {
                isCurrent: false,
                status: "expired",
                endedAt: now,
              },
            },
            { new: true }
          );

          if (!claimed) continue;

          const freePlan = getPlan("free");

          await Subscription.create({
            userId: claimed.userId,
            plan: "free",
            status: "active",
            isCurrent: true,
            billingInterval: "monthly",
            amountMinor: freePlan.price.amountMinor,
            currency: freePlan.price.currency,
            currentPeriodStart: now,
            currentPeriodEnd: null,
            cancelAtPeriodEnd: false,
          });

          await User.findByIdAndUpdate(claimed.userId, {
            $set: {
              "subscription.plan": "free",
              "subscription.status": "active",
              "subscription.startedAt": now,
              "subscription.renewalDate": null,
            },
          });

          console.log(
            "Subscription cancelled and moved to Free:",
            claimed.userId.toString()
          );

          continue;
        }

        const pendingPlan = subscription.pendingPlan;

        if (
          !pendingPlan ||
          pendingPlan.changeType !== "downgrade" ||
          pendingPlan.effectiveAt > now
        ) {
          continue;
        }

        const nextPlan = getPlan(pendingPlan.plan);
        const nextPeriodEnd =
          pendingPlan.plan === "free"
            ? null
            : addOneMonth(now);

        // Atomic claim prevents the same downgrade being applied twice
        // by this scheduler instance.
        const updated = await Subscription.findOneAndUpdate(
          {
            _id: subscription._id,
            isCurrent: true,
            cancelAtPeriodEnd: false,
            "pendingPlan.effectiveAt": { $lte: now },
          },
          {
            $set: {
              plan: pendingPlan.plan,
              status: "active",
              amountMinor: nextPlan.price.amountMinor,
              currency: nextPlan.price.currency,
              currentPeriodStart: now,
              currentPeriodEnd: nextPeriodEnd,
              pendingPlan: null,
            },
          },
          { new: true }
        );

        if (!updated) continue;

        await User.findByIdAndUpdate(updated.userId, {
          $set: {
            "subscription.plan": updated.plan,
            "subscription.status": "active",
            "subscription.startedAt": now,
            "subscription.renewalDate": nextPeriodEnd,
          },
        });

        console.log(
          "Scheduled plan change applied:",
          updated.userId.toString(),
          updated.plan
        );
      } catch (error) {
        console.error(
          "Subscription processing error:",
          subscription._id.toString(),
          error.message
        );
      }
    }
  } catch (error) {
    console.error(
      "Subscription scheduler error:",
      error.message
    );
  } finally {
    isRunning = false;
  }
};

const startSubscriptionScheduler = () => {
  if (schedulerInterval) return;

  console.log("Subscription lifecycle scheduler started.");

  processDueSubscriptions();

  schedulerInterval = setInterval(
    processDueSubscriptions,
    60 * 1000
  );
};

module.exports = {
  startSubscriptionScheduler,
  processDueSubscriptions,
};
