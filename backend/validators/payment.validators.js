import { body } from "express-validator";

export const createOrderValidator = [
  body("appointmentId").optional().isMongoId().withMessage("Invalid appointmentId"),
  body("trackingId").optional().trim().isLength({ max: 40 }),
];

export const verifyPaymentValidator = [
  body("appointmentId").optional().isMongoId().withMessage("Invalid appointmentId"),
  body("trackingId").optional().trim().isLength({ max: 40 }),
  body("orderId").optional().trim().isLength({ max: 120 }),
  body("paymentId").optional().trim().isLength({ max: 120 }),
  body("signature").optional().trim().isLength({ max: 256 }),
];
