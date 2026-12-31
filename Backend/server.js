
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const connectDB = require("./config/db");
const corsOptions = require("./config/corsOptions");

const authRoutes = require("./routes/authRoutes");
const appRoutes = require("./routes/appRoutes");
const privateApiRoutes = require("./routes/privateApiRoutes");
const subscriberRoutes = require("./routes/subscriberRoutes");
const deviceRoutes = require("./routes/deviceRoutes");
const campaignRoutes = require("./routes/campaignRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const safepayWebhookRoutes = require("./routes/safepayWebhookRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const errorMiddleware = require("./middleware/errorMiddleware");

const {
  startCampaignScheduler,
} = require("./services/campaignSchedulerService");

const {
  startSubscriptionScheduler,
} = require("./services/subscriptionSchedulerService");

const app = express();

// Security and CORS middleware
app.use(helmet());
app.use(cors(corsOptions));

// Safepay webhook must receive the original raw request body.
// Keep this route BEFORE express.json().
app.use("/api/webhooks/safepay", safepayWebhookRoutes);

// Normal JSON middleware
app.use(express.json({ limit: "100kb" }));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/apps", appRoutes);
app.use("/api/private", privateApiRoutes);
app.use("/api/subscribers", subscriberRoutes);
app.use("/api/devices", deviceRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/subscription", subscriptionRoutes);
app.use("/api/settings", settingsRoutes);
// Global error handling
app.use(errorMiddleware);

// Start server
const startServer = async () => {
  try {
    await connectDB();

    startCampaignScheduler();
    startSubscriptionScheduler();

    const PORT = process.env.PORT || 5001;

    app.listen(PORT, () => {
      console.log(`Server running on port: ${PORT}`);
    });
  } catch (error) {
    console.error("Server Startup Failed:", error.message);
    process.exit(1);
  }
};

startServer();
