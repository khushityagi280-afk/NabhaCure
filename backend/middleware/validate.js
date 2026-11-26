import { validationResult } from "express-validator";
import { ApiError } from "../utils/ApiResponse.js";

/**
 * Runs express-validator checks and throws an ApiError if validation fails.
 */
export const validate = (req, _res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const mapped = errors.array().map((e) => ({
      field: e.path,
      message: e.msg,
    }));
    throw new ApiError(400, "Validation failed", mapped);
  }
  next();
};
