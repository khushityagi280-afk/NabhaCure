import { Router } from "express";
import {
  createInventory,
  updateInventory,
  deleteInventory,
  getMyInventory,
  getAvailability,
} from "../controllers/inventory.controller.js";
import { authenticate, authorizeRoles } from "../middleware/auth.js";
import {
  createInventoryValidator,
  updateInventoryValidator,
} from "../validators/inventory.validators.js";
import { validate } from "../middleware/validate.js";

const router = Router();

// Public — aggregated stock across pharmacies (medicine search + directory)
router.get("/availability", getAvailability);

// All inventory management requires authenticated pharmacist
router.get("/", authenticate, authorizeRoles("pharmacist"), getMyInventory);
router.post("/", authenticate, authorizeRoles("pharmacist"), createInventoryValidator, validate, createInventory);
router.patch("/:id", authenticate, authorizeRoles("pharmacist"), updateInventoryValidator, validate, updateInventory);
router.delete("/:id", authenticate, authorizeRoles("pharmacist"), deleteInventory);

export default router;
