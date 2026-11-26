import Pharmacy from "../models/Pharmacy.js";
import MedicineInventory from "../models/MedicineInventory.js";
import Pharmacist from "../models/Pharmacist.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";
import { haversineDistance, isValidCoordinate } from "../services/geoService.js";

/**
 * GET /api/pharmacies
 */
export const getPharmacies = asyncHandler(async (req, res) => {
  const { search, city, verified } = req.query;
  const page = parseInt(req.query.page || "1", 10);
  const limit = parseInt(req.query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const query = {};
  if (city) query["address.city"] = { $regex: city, $options: "i" };
  if (verified === "true") query.verificationStatus = "verified";
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { "address.city": { $regex: search, $options: "i" } },
    ];
  }

  const [pharmacies, total] = await Promise.all([
    Pharmacy.find(query).sort({ name: 1 }).skip(skip).limit(limit).lean(),
    Pharmacy.countDocuments(query),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      items: pharmacies,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    }, "Pharmacies retrieved.")
  );
});

/**
 * GET /api/pharmacies/nearby
 */
export const getNearbyPharmacies = asyncHandler(async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const maxDistanceKm = parseFloat(req.query.maxDistance || "50");

  if (!isValidCoordinate(lat, lng)) {
    throw new ApiError(400, "Valid latitude and longitude are required.");
  }

  const pharmacies = await Pharmacy.find({}).lean();

  const items = pharmacies
    .map((p) => {
      const [pLng, pLat] = p.location?.coordinates || [0, 0];
      const distanceKm = haversineDistance(lat, lng, pLat, pLng);
      return { pharmacy: p, distanceKm };
    })
    .filter((x) => x.distanceKm <= maxDistanceKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 50)
    .map(({ pharmacy: p, distanceKm }) => ({
      id: p._id,
      name: p.name,
      address: p.address,
      phone: p.phone,
      email: p.email,
      operatingHours: p.operatingHours,
      verificationStatus: p.verificationStatus,
      isVerified: p.verificationStatus === "verified",
      distanceKm: Math.round(distanceKm * 100) / 100,
      distanceNote: "Approximate straight-line distance, not road distance.",
    }));

  res.status(200).json(new ApiResponse(200, { items, count: items.length }, "Nearby pharmacies retrieved."));
});

/**
 * GET /api/pharmacies/:id/inventory
 */
export const getPharmacyInventory = asyncHandler(async (req, res) => {
  const pharmacyId = req.params.id;
  const pharmacy = await Pharmacy.findById(pharmacyId);
  if (!pharmacy) {
    throw new ApiError(404, "Pharmacy not found.");
  }

  const inventory = await MedicineInventory.find({ pharmacy: pharmacyId })
    .populate("medicine", "name genericName category dosageForm requiresPrescription")
    .lean();

  const ONE_DAY_MS = 24 * 60 * 60 * 1000;
  const now = Date.now();
  const items = inventory.map((inv) => {
    const ageMs = inv.lastUpdated ? now - new Date(inv.lastUpdated).getTime() : null;
    const isStale = ageMs === null || ageMs > 30 * ONE_DAY_MS;
    return {
      id: inv._id,
      medicine: inv.medicine,
      stockQuantity: inv.stockQuantity,
      inStock: inv.inStock,
      price: inv.price,
      batchNumber: inv.batchNumber,
      expiryDate: inv.expiryDate,
      lastUpdated: inv.lastUpdated,
      stockFreshness: isStale ? "unverified" : "verified",
      stockFreshnessNote: isStale
        ? "Stock information is unverified or stale. Please contact the pharmacy to confirm availability."
        : "Stock information was recently updated.",
    };
  });

  res.status(200).json(new ApiResponse(200, { pharmacy, items }, "Pharmacy inventory retrieved."));
});

/* ============================================================
   PHARMACIST DASHBOARD
   ============================================================ */

export const getMyPharmacyProfile = asyncHandler(async (req, res) => {
  const pharmacist = await Pharmacist.findOne({ userId: req.user._id }).populate("pharmacy");
  if (!pharmacist) {
    throw new ApiError(404, "Pharmacist profile not found.");
  }
  res.status(200).json(
    new ApiResponse(200, {
      pharmacist: {
        id: pharmacist._id,
        verificationStatus: pharmacist.verificationStatus,
        isVerified: pharmacist.verificationStatus === "verified",
        licenseNumber: pharmacist.licenseNumber,
      },
      pharmacy: pharmacist.pharmacy,
    }, "Pharmacy profile retrieved.")
  );
});
