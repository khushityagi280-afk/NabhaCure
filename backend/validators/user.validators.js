import { body } from "express-validator";

export const updateProfileValidator = [
  body("fullName")
    .optional()
    .trim()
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
  body("preferredLanguage")
    .optional()
    .isIn(["en", "hi", "pa"])
    .withMessage("Invalid preferred language"),
  body("profileImage").optional().trim(),
];
