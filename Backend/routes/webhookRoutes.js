
const express = require("express");
const router = express.Router();

const {
  receiveSafepayWebhook,
} = require("../controllers/safepayWebhookController");

router.post("/safepay", receiveSafepayWebhook);

module.exports = router;
