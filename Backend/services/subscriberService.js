const Subscriber = require("../models/Subscriber");
const App = require("../models/App");
const AppError = require("../utils/AppError");

// Register subscriber from a website
const registerSubscriber = async (appId, data) => {
  const subscriberData = {
    app: appId,
    name: data.name,
    email: data.email,
    consent: {
      granted: true,
      grantedAt: new Date(),
      source: "web",
    },
    status: "active",
  };

  // Update existing subscriber or create a new one
  if (data.externalId) {
    subscriberData.externalId = data.externalId;

    const subscriber = await Subscriber.findOneAndUpdate(
      {
        app: appId,
        externalId: data.externalId,
      },
      {
        $set: subscriberData,
      },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true,
      }
    );

    return {
      subscriber,
      statusCode: 200,
    };
  }

  // Create subscriber without external ID
  const subscriber = await Subscriber.create(subscriberData);

  return {
    subscriber,
    statusCode: 201,
  };
};

// Get subscribers for customer's application
const getAppSubscribers = async (userId, appId) => {
  const app = await App.findOne({
    _id: appId,
    userId,
  });

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  const subscribers = await Subscriber.find({
    app: app._id,
  }).sort({ createdAt: -1 });

  return subscribers;
};

// Update subscriber details
const updateSubscriber = async (
  userId,
  appId,
  subscriberId,
  updates
) => {
  // Verify application ownership
  const app = await App.findOne({
    _id: appId,
    userId,
  });

  if (!app) {
    throw new AppError("Application not found", 404);
  }

  // Only update subscriber belonging to this application
  const subscriber = await Subscriber.findOneAndUpdate(
    {
      _id: subscriberId,
      app: app._id,
    },
    {
      $set: updates,
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!subscriber) {
    throw new AppError("Subscriber not found", 404);
  }

  return subscriber;
};

// Public unsubscribe endpoint
const unsubscribeSubscriber = async (appId, subscriberId) => {
  const subscriber = await Subscriber.findOneAndUpdate(
    {
      _id: subscriberId,
      app: appId,
    },
    {
      $set: {
        status: "unsubscribed",
        "consent.granted": false,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!subscriber) {
    throw new AppError("Subscriber not found", 404);
  }

  return subscriber;
};

module.exports = {
  registerSubscriber,
  getAppSubscribers,
  updateSubscriber,
  unsubscribeSubscriber,
};
