import { body } from "express-validator";

export const createInventoryValidator = [
  // pharmacyId is derived from the authenticated pharmacist, not from the body
  body("medicineId").notEmpty().withMessage("Medicine ID is required"),
  body("stockQuantity")
    .isInt({ min: 0 })
    .withMessage("Stock quantity must be a non-negative integer"),
  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Price must be a non-negative number"),
  body("batchNumber").optional().trim(),
  body("expiryDate").optional().isISO8601().withMessage("Invalid expiry date"),
];

export const updateInventoryValidator = [
  body("stockQuantity")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Stock quantity must be a non-negative integer"),
  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Price must be a non-negative number"),
  body("batchNumber").optional().trim(),
  body("expiryDate").optional().isISO8601().withMessage("Invalid expiry date"),
];
