import { body } from "express-validator";

export const requestConsultationValidator = [
  body("appointmentId").optional(),
  body("doctorId").notEmpty().withMessage("Doctor ID is required"),
  body("type")
    .isIn(["video", "audio"])
    .withMessage("Consultation type must be video or audio"),
];

export const endConsultationValidator = [
  body("notes").optional().trim().isLength({ max: 2000 }),
];
