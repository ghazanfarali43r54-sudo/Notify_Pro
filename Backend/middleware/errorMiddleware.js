
const AppError = require("../utils/AppError");

const errorMiddleware = (err, req, res, next) => {
  let error = err;

  // MongoDB invalid ObjectId
  if (error.name === "CastError") {
    error = new AppError("Invalid ID provided", 400);
  }

  // MongoDB duplicate key
  if (error.code === 11000) {
    error = new AppError("This record already exists", 409);
  }

  // Mongoose validation error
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
