
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createApp,
  getMyApps,
  getAppById,
  updateApp,
} = require("../controllers/appController");

const {
  validateCreateApp,
  validateAppId,
  validateUpdateApp,
} = require("../validators/appValidator");

// All application routes require authentication
router.use(protect);

// Create application
router.post("/", validateCreateApp, createApp);

// Get all applications
router.get("/", getMyApps);

// Get single application
router.get("/:id", validateAppId, getAppById);

// Update application
router.put("/:id", validateAppId, validateUpdateApp, updateApp);

module.exports = router;
