require("dotenv").config();
const express = require("express");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const appRoutes = require("./routes/appRoutes");
const privateApiRoutes = require("./routes/privateApiRoutes");
const subscriberRoutes = require("./routes/subscriberRoutes");
const deviceRoutes = require("./routes/deviceRoutes");
const errorMiddleware = require("./middleware/errorMiddleware");
const campaignRoutes = require("./routes/campaignRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const {
  startCampaignScheduler,
} = require("./services/campaignSchedulerService");
const {
  startSubscriptionScheduler,
} = require("./services/subscriptionSchedulerService");
const cors = require("cors");
const corsOptions = require("./config/corsOptions");
const helmet = require("helmet");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const webhookRoutes = require("./routes/webhookRoutes");
const safepayWebhookRoutes = require("./routes/safepayWebhookRoutes");

const app = express();

// Middleware
app.use(helmet());
app.use(cors(corsOptions));
app.use("/api/webhooks/safepay", safepayWebhookRoutes);
app.use(express.json({ limit: "100kb" }));
app.use("/api/webhooks", webhookRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/apps", appRoutes);
app.use("/api/private", privateApiRoutes);
app.use("/api/subscribers", subscriberRoutes);
app.use("/api/devices", deviceRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/subscription", subscriptionRoutes);


// Global middleware for error handling
app.use(errorMiddleware);

// Health Check Route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Notify Pro API is running",
  });
});

// Start Server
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
