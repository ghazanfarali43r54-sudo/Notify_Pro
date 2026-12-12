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
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/apps", appRoutes);
app.use("/api/private", privateApiRoutes);
app.use("/api/subscribers", subscriberRoutes);
app.use("/api/devices", deviceRoutes);
app.use("/api/campaigns", campaignRoutes); 
app.use("/api/dashboard", dashboardRoutes); 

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
