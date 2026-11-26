import Medicine from "../models/Medicine.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";

/**
 * GET /api/medicines
 * Search medicines by name, generic name, or category. Public endpoint.
 * Query params: search, category, page, limit
 */
export const getMedicines = asyncHandler(async (req, res) => {
  const { search, category } = req.query;
  const page = parseInt(req.query.page || "1", 10);
  const limit = parseInt(req.query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const query = {};
  if (category) query.category = { $regex: category, $options: "i" };
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { genericName: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];
  }

  const [medicines, total] = await Promise.all([
    Medicine.find(query).sort({ name: 1 }).skip(skip).limit(limit).lean(),
    Medicine.countDocuments(query),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      items: medicines,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    }, "Medicines retrieved.")
  );
});

/**
 * GET /api/medicines/:id
 */
export const getMedicineById = asyncHandler(async (req, res) => {
  const medicine = await Medicine.findById(req.params.id).lean();
  if (!medicine) {
    throw new ApiError(404, "Medicine not found.");
  }

  // Add informational disclaimer
  res.status(200).json(
    new ApiResponse(200, {
      ...medicine,
      disclaimer: "This is general information and not a prescription. Consult a pharmacist or doctor before use.",
    }, "Medicine retrieved.")
  );
});

/**
 * GET /api/medicines/categories
 */
export const getMedicineCategories = asyncHandler(async (_req, res) => {
  const categories = await Medicine.distinct("category");
  res.status(200).json(new ApiResponse(200, { categories }, "Categories retrieved."));
});

/**
 * POST /api/medicines
 * Pharmacists (and admins) can add a new medicine to the public catalogue,
 * so it immediately appears in the Medicines search.
 */
export const createMedicine = asyncHandler(async (req, res) => {
  const { name, category, usage, dosage, description, dosageForm, requiresPrescription, sideEffects } = req.body;

  const normaliseSideEffects = () => {
    if (Array.isArray(sideEffects)) return sideEffects.map((s) => String(s).trim()).filter(Boolean);
    if (typeof sideEffects === "string") {
      return sideEffects.split(",").map((s) => s.trim()).filter(Boolean);
    }
    return [];
  };

  const medicine = await Medicine.create({
    name: String(name).trim(),
    category: category?.trim() || "General",
    usage: usage?.trim() || "",
    dosage: dosage?.trim() || "",
    description: description?.trim() || "",
    dosageForm: dosageForm?.trim() || "",
    requiresPrescription: !!requiresPrescription,
    sideEffects: normaliseSideEffects(),
    isDemo: true,
  });

  res.status(201).json(new ApiResponse(201, medicine, "Medicine added to the catalogue."));
});

/**
 * PATCH /api/medicines/:id
 * Pharmacists (and admins) can edit a medicine's details. The change is
 * immediate and shows up everywhere the catalogue is read (e.g. medicine search).
 */
export const updateMedicine = asyncHandler(async (req, res) => {
  const { name, category, usage, dosage, description, dosageForm, requiresPrescription, sideEffects } = req.body;

  const medicine = await Medicine.findById(req.params.id);
  if (!medicine) {
    throw new ApiError(404, "Medicine not found.");
  }

  if (name !== undefined) {
    const trimmed = String(name).trim();
    if (!trimmed) throw new ApiError(400, "Medicine name cannot be empty.");
    medicine.name = trimmed;
  }
  if (category !== undefined) medicine.category = String(category).trim() || "General";
  if (usage !== undefined) medicine.usage = String(usage).trim();
  if (dosage !== undefined) medicine.dosage = String(dosage).trim();
  if (description !== undefined) medicine.description = String(description).trim();
  if (dosageForm !== undefined) medicine.dosageForm = String(dosageForm).trim();
  if (requiresPrescription !== undefined) medicine.requiresPrescription = !!requiresPrescription;
  if (sideEffects !== undefined) {
    medicine.sideEffects = Array.isArray(sideEffects)
      ? sideEffects.map((s) => String(s).trim()).filter(Boolean)
      : String(sideEffects).split(",").map((s) => s.trim()).filter(Boolean);
  }

  await medicine.save();
  res.status(200).json(new ApiResponse(200, medicine, "Medicine updated."));
});
