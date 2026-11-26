import { Router } from "express";
import {
  analyzeSymptoms,
  getSymptomHistory,
  deleteSymptomHistory,
} from "../controllers/symptom.controller.js";
import { authenticate, optionalAuthenticate } from "../middleware/auth.js";
import { analyzeSymptomValidator } from "../validators/symptom.validators.js";
import { validate } from "../middleware/validate.js";

const router = Router();

// Public (guests allowed) — optional auth so authenticated users can save history
router.post("/analyze", optionalAuthenticate, analyzeSymptomValidator, validate, analyzeSymptoms);

// Protected — patient history
router.get("/history", authenticate, getSymptomHistory);
router.delete("/history/:id", authenticate, deleteSymptomHistory);

export default router;
