import { Router } from "express";
import {
  getDoctors,
  getDoctorById,
  getDoctorAvailability,
  getNearbyDoctors,
  getMyDoctorProfile,
  getMyDoctorAppointments,
  updateAppointmentStatus,
  updateAvailability,
} from "../controllers/doctor.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.js";
import { updateAppointmentStatusValidator } from "../validators/appointment.validators.js";
import { validate } from "../middleware/validate.js";

const router = Router();

// Public endpoints
router.get("/", getDoctors);
router.get("/nearby", getNearbyDoctors);
router.get("/:id", getDoctorById);
router.get("/:id/availability", getDoctorAvailability);

// Doctor dashboard (authenticated doctor only)
router.get("/me/profile", authenticate, authorizeRoles("doctor"), getMyDoctorProfile);
router.get("/me/appointments", authenticate, authorizeRoles("doctor"), getMyDoctorAppointments);
router.patch(
  "/me/appointments/:id/status",
  authenticate,
  authorizeRoles("doctor"),
  updateAppointmentStatusValidator,
  validate,
  updateAppointmentStatus
);
router.patch("/me/availability", authenticate, authorizeRoles("doctor"), updateAvailability);

export default router;
