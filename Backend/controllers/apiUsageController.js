const {
  getAppUsage: getAppUsageService,
} = require("../services/apiUsageService");

const getAppUsage = async (req, res, next) => {
  try {
    res.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate, proxy-revalidate"
    );
    res.set("Pragma", "no-cache");
    res.set("Expires", "0");
    const result = await getAppUsageService(
      req.user._id,
      req.params.id,
      req.query
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAppUsage,
};
