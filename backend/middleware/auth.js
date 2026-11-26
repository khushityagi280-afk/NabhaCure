import jwt from "jsonwebtoken";
import { ApiError, asyncHandler } from "../utils/ApiResponse.js";
import User from "../models/User.js";

/**
 * Verifies the JWT from the Authorization header and attaches the user to req.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader =
    req.headers.authorization || req.headers.Authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required. Please log in.");
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    throw new ApiError(401, "Authentication required. Invalid token format.");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET || "dev-secret-change-me");
  } catch (err) {
    throw new ApiError(401, "Invalid or expired token.");
  }

  const user = await User.findById(decoded.userId);
  if (!user) {
    throw new ApiError(401, "User associated with this token no longer exists.");
  }
  if (user.accountStatus !== "active") {
    throw new ApiError(403, "Account is not active.");
  }

  req.user = user;
  next();
});

/**
 * Role-based authorization middleware.
 * Usage: router.get("/", authenticate, authorizeRoles("doctor", "admin"), handler)
 */
export const authorizeRoles = (...roles) =>
  (req, _res, next) => {
    if (!req.user) {
      throw new ApiError(401, "Authentication required.");
    }
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, "You do not have permission to perform this action.");
    }
    next();
  };

/**
 * Optional authentication — sets req.user if a valid token is present,
 * but does not throw if no token is provided. Useful for public endpoints
 * that may personalize responses for authenticated users.
 */
export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }
  const token = authHeader.split(" ")[1];
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "dev-secret-change-me");
    const user = await User.findById(decoded.userId);
    if (user && user.accountStatus === "active") {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired tokens on optional auth
  }
  next();
});
