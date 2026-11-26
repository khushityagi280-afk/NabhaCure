import { body } from "express-validator";

export const signupValidator = [
  body("fullName")
    .trim()
    .notEmpty()
    .withMessage("Full name is required")
    .isLength({ min: 2, max: 80 })
    .withMessage("Name must be between 2 and 80 characters"),

  body("email")
    .optional({ values: "falsy" })
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail(),

  body("phone")
    .optional({ values: "falsy" })
    .matches(/^\+?[0-9\s\-()]{7,15}$/)
    .withMessage("Invalid phone number"),

  body("password")
    .isLength({ min: 6, max: 128 })
    .withMessage("Password must be at least 6 characters"),

  body("role")
    .optional()
    .isIn(["patient", "doctor", "pharmacist", "admin"])
    .withMessage("Invalid role"),

  body("preferredLanguage")
    .optional()
    .isIn(["en", "hi", "pa"])
    .withMessage("Invalid preferred language"),
];

export const loginValidator = [
  body("email")
    .optional({ values: "falsy" })
    .isEmail()
    .withMessage("Invalid email format"),

  body("phone")
    .optional({ values: "falsy" })
    .matches(/^\+?[0-9\s\-()]{7,15}$/)
    .withMessage("Invalid phone number"),

  body("password").notEmpty().withMessage("Password is required"),
];
