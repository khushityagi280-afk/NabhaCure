import mongoose from "mongoose";

const medicineInventorySchema = new mongoose.Schema(
  {
    pharmacy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pharmacy",
      required: true,
      index: true,
    },
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Medicine",
      required: true,
      index: true,
    },
    stockQuantity: {
      type: Number,
      min: 0,
      default: 0,
    },
    inStock: {
      type: Boolean,
      default: false,
    },
    stockStatus: {
      type: String,
      enum: ["in_stock", "low_stock", "out_of_stock", "unverified"],
      default: "unverified",
      index: true,
    },
    price: {
      type: Number,
      min: 0,
      default: 0,
    },
    batchNumber: {
      type: String,
      trim: true,
      default: "",
    },
    expiryDate: {
      type: Date,
    },
    lastUpdated: {
      type: Date,
      default: Date.now,
    },
    lastUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Unique composite: one inventory entry per pharmacy + medicine
medicineInventorySchema.index({ pharmacy: 1, medicine: 1 }, { unique: true });

// Auto-set stock status and timestamps based on quantity and staleness
medicineInventorySchema.pre("save", function (next) {
  if (this.stockQuantity > 10) {
    this.stockStatus = "in_stock";
  } else if (this.stockQuantity > 0) {
    this.stockStatus = "low_stock";
  } else {
    this.stockStatus = "out_of_stock";
  }
  this.inStock = this.stockQuantity > 0;
  const now = new Date();
  this.lastUpdated = now;
  this.lastUpdatedAt = now;
  next();
});

// Virtual to determine if stock data is fresh (verified) or stale
medicineInventorySchema.virtual("isVerified").get(function () {
  if (!this.lastUpdatedAt) return false;
  const STALE_THRESHOLD_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
  return Date.now() - this.lastUpdatedAt.getTime() <= STALE_THRESHOLD_MS;
});

// Virtual to return the availability display string
medicineInventorySchema.virtual("availabilityLabel").get(function () {
  if (!this.isVerified) return "Availability Not Verified";
  if (this.stockStatus === "out_of_stock") return "Out of Stock";
  if (this.stockStatus === "low_stock") return "Low Stock";
  return "In Stock";
});

const MedicineInventory = mongoose.model("MedicineInventory", medicineInventorySchema);
export default MedicineInventory;
