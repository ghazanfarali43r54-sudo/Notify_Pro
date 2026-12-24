const express = require("express");
const router = express.Router();

const {
  receiveSafepayWebhook,
} = require("../controllers/safepayWebhookController");

router.post(
  "/",
  express.raw({ type: "application/json" }),
  receiveSafepayWebhook
);

module.exports = router;