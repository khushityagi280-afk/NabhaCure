import { Router } from "express";
import { signup, login, getMe, logout } from "../controllers/auth.controller.js";
import { signupValidator, loginValidator } from "../validators/auth.validators.js";
import { validate } from "../middleware/validate.js";
import { authenticate } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";

const router = Router();

router.post("/signup", authLimiter, signupValidator, validate, signup);
router.post("/login", authLimiter, loginValidator, validate, login);
router.get("/me", authenticate, getMe);
router.post("/logout", authenticate, logout);

export default router;
