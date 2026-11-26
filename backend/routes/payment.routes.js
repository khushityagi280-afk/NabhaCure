import { Router } from "express";
import {
  createPaymentOrder,
  verifyPayment,
  getPaymentConfig,
} from "../controllers/payment.controller.js";
import { authenticate } from "../middleware/auth.js";
import { createOrderValidator, verifyPaymentValidator } from "../validators/payment.validators.js";
import { validate } from "../middleware/validate.js";

const router = Router();

// Public — lets the client know if it should open the Razorpay checkout or run
// the mock payment simulation.
router.get("/config", getPaymentConfig);

// Protected — the patient pays for their own appointment.
router.post("/order", authenticate, createOrderValidator, validate, createPaymentOrder);
router.post("/verify", authenticate, verifyPaymentValidator, validate, verifyPayment);

export default router;
