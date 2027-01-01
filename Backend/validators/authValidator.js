const AppError = require("../utils/AppError");

// Validate registration data
const validateRegister = (req, res, next) => {
  try {
    const { name, email, password, companyName } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      throw new AppError("Name, email and password are required", 400);
    }

    if (password.length < 8) {
      throw new AppError("Password must be at least 8 characters", 400);
    }

    if (companyName !== undefined && typeof companyName !== "string") {
      throw new AppError("Company name must be a string", 400);
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      throw new AppError("Please provide a valid email address", 400);
    }

    req.validatedBody = {
      name: name.trim(),
      email: normalizedEmail,
      password,
      companyName: companyName?.trim() || "", // validator mein rakha (data)
    };

    next(); // sab theek hai, agla function (registerUser) chalao
  } catch (error) {
    next(error); // masla hai, controller skip karo, error handler par jao
  }
};

// Validate login data
const validateLogin = (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      throw new AppError("Email and password are required", 400);
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      throw new AppError("Please provide a valid email address", 400);
    }

    req.validatedBody = {
      email: normalizedEmail,
      password,
    };

    next();
  } catch (error) {
    next(error);
  }
};
// Validate Google authentication credential
const validateGoogleLogin = (req, res, next) => {
  try {
    const { credential } = req.body;

    if (
      typeof credential !== "string" ||
      !credential.trim() ||
      credential.length > 10000
    ) {
      throw new AppError("A valid Google credential is required", 400);
    }

    req.validatedBody = {
      credential: credential.trim(),
    };

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  validateRegister,
  validateLogin,
  validateGoogleLogin,
};
