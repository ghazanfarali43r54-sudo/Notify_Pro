const express = require("express");
const { protect } = require("../middleware/authMiddleware");
const dashboardController = require("../controllers/dashboardController");

const router = express.Router();

// All dashboard routes require authentication
router.get("/overview", protect, dashboardController.getOverview);

module.exports = router;