
const ApiUsage = require("../models/ApiUsage");

const trackApiUsage = (source) => {
  return (req, res, next) => {
    const startTime = process.hrtime.bigint();

    res.once("finish", () => {
      const endTime = process.hrtime.bigint();

      const responseTimeMs = Number(endTime - startTime) / 1e6;

      const routePath = req.route?.path || req.path;
      const endpoint = `${req.baseUrl || ""}${routePath}`.substring(
        0,
        300
      );

      ApiUsage.create({
        app: req.notifyApp._id,
        source,
        method: req.method,
        endpoint,
        statusCode: res.statusCode,
        responseTimeMs: Math.round(responseTimeMs),
      }).catch((error) => {
        console.error("API Usage Tracking Error:", error.message);
      });
    });

    next();
  };
};

module.exports = trackApiUsage;
