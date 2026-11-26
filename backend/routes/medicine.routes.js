import { Router } from "express";
import {
  getMedicines,
  getMedicineById,
  getMedicineCategories,
  createMedicine,
  updateMedicine,
} from "../controllers/medicine.controller.js";
import { createMedicineValidator, updateMedicineValidator } from "../validators/medicine.validators.js";
import { validate } from "../middleware/validate.js";
import { authenticate, authorizeRoles } from "../middleware/auth.js";

const router = Router();

router.get("/", getMedicines);
router.get("/categories", getMedicineCategories);
// Pharmacists (and admins) can add a new medicine to the catalogue.
router.post(
  "/",
  authenticate,
  authorizeRoles("pharmacist", "admin"),
  createMedicineValidator,
  validate,
  createMedicine
);
// Pharmacists (and admins) can edit an existing medicine's details.
router.patch(
  "/:id",
  authenticate,
  authorizeRoles("pharmacist", "admin"),
  updateMedicineValidator,
  validate,
  updateMedicine
);
router.get("/:id", getMedicineById);

export default router;
