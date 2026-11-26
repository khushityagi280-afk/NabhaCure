import { Router } from "express";
import {
  createAppointment,
  getMyAppointments,
  getAppointmentById,
  trackAppointment,
  cancelAppointment,
  rescheduleAppointment,
} from "../controllers/appointment.controller.js";
import { authenticate } from "../middleware/auth.js";
import {
  createAppointmentValidator,
  rescheduleValidator,
} from "../validators/appointment.validators.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.post("/", authenticate, createAppointmentValidator, validate, createAppointment);
router.get("/my", authenticate, getMyAppointments);
// Public — no login required to look up an appointment by tracking ID
router.get("/track/:ref", trackAppointment);
router.get("/:id", authenticate, getAppointmentById);
router.patch("/:id/cancel", authenticate, cancelAppointment);
router.patch("/:id/reschedule", authenticate, rescheduleValidator, validate, rescheduleAppointment);

export default router;
