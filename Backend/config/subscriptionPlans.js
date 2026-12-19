
const PLANS = {
  free: {
    key: "free",
    name: "Free",
    monthlyRequests: 10000,
    requestsPerMinute: 60,
    maxApplications: 1,
    warningThreshold: 80,
    analytics: "basic",
    price: {
      monthly: 0,
      currency: "USD",
      amountMinor: 0,
    },
  },

  starter: {
    key: "starter",
    name: "Starter",
    monthlyRequests: 100000,
    requestsPerMinute: 300,
    maxApplications: 5,
    warningThreshold: 80,
    analytics: "advanced",
    price: {
      monthly: 9,
      currency: "USD",
      amountMinor: 900,
    },
  },

  pro: {
    key: "pro",
    name: "Pro",
    monthlyRequests: 1000000,
    requestsPerMinute: 1000,
    maxApplications: 20,
    warningThreshold: 80,
    analytics: "advanced",
    price: {
      monthly: 29,
      currency: "USD",
      amountMinor: 2900,
    },
  },
};

const getPlan = (planKey = "free") => {
  return PLANS[planKey] || PLANS.free;
};

module.exports = {
  PLANS,
  getPlan,
};
