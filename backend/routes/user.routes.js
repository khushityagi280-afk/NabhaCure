import { Router } from "express";
import {
  getMyProfile,
  updateMyProfile,
  getMySymptomHistory,
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteMyAccount,
} from "../controllers/user.controller.js";
import { updateProfileValidator } from "../validators/user.validators.js";
import { validate } from "../middleware/validate.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

router.get("/me", authenticate, getMyProfile);
router.patch("/me", authenticate, updateProfileValidator, validate, updateMyProfile);
router.get("/me/symptom-history", authenticate, getMySymptomHistory);
router.get("/me/notifications", authenticate, getMyNotifications);
router.patch("/me/notifications/read-all", authenticate, markAllNotificationsRead);
router.patch("/me/notifications/:id/read", authenticate, markNotificationRead);
router.delete("/me", authenticate, deleteMyAccount);

export default router;
