
const express = require("express");
const router = express.Router();

const apiKeyAuth = require("../middleware/apiKeyMiddleware");

// This route requires a valid application API key
router.get("/test", apiKeyAuth, (req, res) => {
  res.status(200).json({
    success: true,
    message: "API key authentication successful",
    application: {
      id: req.notifyApp._id,
      appId: req.notifyApp.appId,
      name: req.notifyApp.name,
      status: req.notifyApp.status,
    },
  });
});

module.exports = router;
