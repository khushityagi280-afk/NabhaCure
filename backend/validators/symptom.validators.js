import { body } from "express-validator";

export const analyzeSymptomValidator = [
  body("symptoms")
    .trim()
    .notEmpty()
    .withMessage("Symptoms text is required")
    .isLength({ min: 2, max: 2000 })
    .withMessage("Symptoms must be between 2 and 2000 characters"),
  body("language")
    .optional()
    .isIn(["en", "hi", "pa"])
    .withMessage("Language must be en, hi, or pa"),
  body("consentToSave")
    .optional()
    .isBoolean()
    .withMessage("consentToSave must be a boolean"),
  body("answers")
    .optional()
    .isArray({ max: 6 })
    .withMessage("answers must be an array of up to 6 items"),
  body("answers.*.id").optional().trim().isLength({ max: 40 }),
  body("answers.*.value").optional().trim().isLength({ max: 60 }),
];
