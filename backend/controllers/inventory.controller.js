import MedicineInventory from "../models/MedicineInventory.js";
import Pharmacist from "../models/Pharmacist.js";
import Medicine from "../models/Medicine.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";

const getAuthorizedPharmacy = async (user) => {
  const pharmacist = await Pharmacist.findOne({ userId: user._id });
  if (!pharmacist) {
    throw new ApiError(404, "Pharmacist profile not found.");
  }
  if (pharmacist.verificationStatus !== "verified") {
    throw new ApiError(403, "Your pharmacist account is not verified.");
  }
  return pharmacist.pharmacy;
};

export const createInventory = asyncHandler(async (req, res) => {
  const { medicineId, stockQuantity, price, batchNumber, expiryDate } = req.body;

  const pharmacyId = await getAuthorizedPharmacy(req.user);

  const medicine = await Medicine.findById(medicineId);
  if (!medicine) {
    throw new ApiError(404, "Medicine not found.");
  }

  const inventory = await MedicineInventory.findOneAndUpdate(
    { pharmacy: pharmacyId, medicine: medicineId },
    {
      stockQuantity,
      price: price ?? 0,
      batchNumber: batchNumber || "",
      expiryDate: expiryDate || undefined,
      lastUpdated: new Date(),
    },
    { new: true, runValidators: true, upsert: true, setDefaultsOnInsert: true }
  );

  res.status(201).json(
    new ApiResponse(201, {
      id: inventory._id,
      medicine: { id: medicine._id, name: medicine.name },
      stockQuantity: inventory.stockQuantity,
      inStock: inventory.inStock,
      price: inventory.price,
      lastUpdated: inventory.lastUpdated,
    }, "Inventory item created/updated.")
  );
});

export const updateInventory = asyncHandler(async (req, res) => {
  const { stockQuantity, price, batchNumber, expiryDate } = req.body;
  const pharmacyId = await getAuthorizedPharmacy(req.user);

  const inventory = await MedicineInventory.findOneAndUpdate(
    { _id: req.params.id, pharmacy: pharmacyId },
    {
      ...(stockQuantity !== undefined && { stockQuantity }),
      ...(price !== undefined && { price }),
      ...(batchNumber !== undefined && { batchNumber }),
      ...(expiryDate !== undefined && { expiryDate }),
      lastUpdated: new Date(),
    },
    { new: true, runValidators: true }
  ).populate("medicine", "name");

  if (!inventory) {
    throw new ApiError(404, "Inventory item not found or you are not authorized.");
  }

  res.status(200).json(new ApiResponse(200, inventory, "Inventory updated."));
});

export const deleteInventory = asyncHandler(async (req, res) => {
  const pharmacyId = await getAuthorizedPharmacy(req.user);

  const inventory = await MedicineInventory.findOneAndDelete({
    _id: req.params.id,
    pharmacy: pharmacyId,
  });

  if (!inventory) {
    throw new ApiError(404, "Inventory item not found or you are not authorized.");
  }

  res.status(200).json(new ApiResponse(200, null, "Inventory item deleted."));
});

export const getMyInventory = asyncHandler(async (req, res) => {
  const pharmacyId = await getAuthorizedPharmacy(req.user);

  const inventory = await MedicineInventory.find({ pharmacy: pharmacyId })
    .populate("medicine", "name genericName category")
    .sort({ lastUpdated: -1 })
    .lean();

  res.status(200).json(new ApiResponse(200, { items: inventory }, "Inventory retrieved."));
});

/**
 * GET /api/inventory/availability
 * Public — flattens stock across every pharmacy so the medicine search and
 * pharmacy directory can join them client-side.
 */
export const getAvailability = asyncHandler(async (_req, res) => {
  const rows = await MedicineInventory.find({})
    .populate("medicine", "name genericName category dosageForm requiresPrescription")
    .populate("pharmacy", "name address phone operatingHours verificationStatus")
    .lean();

  const items = rows.map((r) => ({
    id: r._id,
    pharmacyId: r.pharmacy?._id || r.pharmacy,
    pharmacyName: r.pharmacy?.name || "",
    pharmacyAddress: r.pharmacy?.address || null,
    pharmacyPhone: r.pharmacy?.phone || "",
    pharmacyHours: r.pharmacy?.operatingHours || null,
    medicineId: r.medicine?._id || r.medicine,
    medicineName: r.medicine?.name || "",
    medicineCategory: r.medicine?.category || "",
    stockQuantity: r.stockQuantity,
    // Derived from quantity: findOneAndUpdate bypasses the pre-save hook.
    inStock: r.stockQuantity > 0,
    price: r.price,
  }));

  res.status(200).json(new ApiResponse(200, { items }, "Availability retrieved."));
});
