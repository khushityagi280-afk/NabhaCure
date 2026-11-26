import { Router } from "express";
import {
  getPharmacies,
  getNearbyPharmacies,
  getPharmacyInventory,
  getMyPharmacyProfile,
} from "../controllers/pharmacy.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.js";

const router = Router();

// Public endpoints
router.get("/", getPharmacies);
router.get("/nearby", getNearbyPharmacies);
router.get("/:id/inventory", getPharmacyInventory);

// Pharmacist dashboard
router.get("/me/profile", authenticate, authorizeRoles("pharmacist"), getMyPharmacyProfile);

export default router;
