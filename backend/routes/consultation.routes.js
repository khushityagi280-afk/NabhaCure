import { Router } from "express";
import {
  requestConsultation,
  acceptConsultation,
  getConsultation,
  endConsultation,
} from "../controllers/consultation.controller.js";
import { authenticate } from "../middleware/auth.js";
import {
  requestConsultationValidator,
  endConsultationValidator,
} from "../validators/consultation.validators.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.post("/request", authenticate, requestConsultationValidator, validate, requestConsultation);
router.post("/:id/accept", authenticate, acceptConsultation);
router.get("/:id", authenticate, getConsultation);
router.patch("/:id/end", authenticate, endConsultationValidator, validate, endConsultation);

export default router;
