
const AppError = require("../utils/AppError");

const errorMiddleware = (err, req, res, next) => {
  let error = err;

  if (error.type === "entity.too.large") {
    error = new AppError("Request body is too large", 413);
  }

  if (error.type === "entity.parse.failed") {
    error = new AppError("Invalid JSON request body", 400);
  }

  if (error.name === "CastError") {
    error = new AppError("Invalid ID provided", 400);
  }

  if (error.code === 11000) {
    error = new AppError("This record already exists", 409);
  }

  if (error.name === "ValidationError") {
    error = new AppError(error.message, 400);
  }

  const statusCode = error.statusCode || 500;

  const message =
    statusCode === 500
      ? "Internal server error"
      : error.message;

  if (statusCode === 500) {
    console.error("Server Error:", err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = errorMiddleware;
