import { body } from "express-validator";

export const createMedicineValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Medicine name is required")
    .isLength({ max: 120 })
    .withMessage("Medicine name is too long"),
  body("category").optional({ values: "falsy" }).trim().isLength({ max: 60 }),
  body("usage").optional({ values: "falsy" }).trim().isLength({ max: 500 }),
  body("dosage").optional({ values: "falsy" }).trim().isLength({ max: 200 }),
  body("description").optional({ values: "falsy" }).trim().isLength({ max: 1000 }),
  body("dosageForm").optional({ values: "falsy" }).trim().isLength({ max: 60 }),
  body("requiresPrescription").optional().isBoolean().withMessage("requiresPrescription must be a boolean"),
  body("sideEffects").optional(),
];

// Same fields, but everything is optional so a pharmacist can patch only what
// they changed (e.g. just the name, or just the category).
export const updateMedicineValidator = [
  body("name").optional({ values: "falsy" }).trim().isLength({ max: 120 }).withMessage("Medicine name is too long"),
  body("category").optional({ values: "falsy" }).trim().isLength({ max: 60 }),
  body("usage").optional({ values: "falsy" }).trim().isLength({ max: 500 }),
  body("dosage").optional({ values: "falsy" }).trim().isLength({ max: 200 }),
  body("description").optional({ values: "falsy" }).trim().isLength({ max: 1000 }),
  body("dosageForm").optional({ values: "falsy" }).trim().isLength({ max: 60 }),
  body("requiresPrescription").optional().isBoolean().withMessage("requiresPrescription must be a boolean"),
  body("sideEffects").optional(),
];
