import { body, param } from "express-validator";

export const createAppointmentValidator = [
  body("doctorId").notEmpty().withMessage("Doctor ID is required"),
  body("date")
    .notEmpty()
    .withMessage("Date is required")
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("Date must be in YYYY-MM-DD format"),
  body("slot")
    .notEmpty()
    .withMessage("Time slot is required")
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("Slot must be in HH:mm format"),
  body("consultationType")
    .isIn(["in-person", "in-clinic", "video", "audio"])
    .withMessage("Consultation type must be in-person, video, or audio"),
  body("reason").optional().trim().isLength({ max: 500 }),
  body("patientName").optional().trim().isLength({ max: 120 }),
  body("patientPhone").optional().trim().isLength({ max: 20 }),
  body("patientAge").optional().isInt({ min: 1, max: 120 }).withMessage("Age must be between 1 and 120"),
  body("amount").optional().isFloat({ min: 0 }).withMessage("Amount must be a positive number"),
];

export const rescheduleValidator = [
  param("id").notEmpty().withMessage("Appointment ID is required"),
  body("date")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("Date must be in YYYY-MM-DD format"),
  body("slot")
    .optional()
    .matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .withMessage("Slot must be in HH:mm format"),
];

export const updateAppointmentStatusValidator = [
  body("status")
    .isIn(["confirmed", "completed", "cancelled", "no-show"])
    .withMessage("Invalid status"),
];
