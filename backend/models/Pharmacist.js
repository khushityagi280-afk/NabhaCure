import mongoose from "mongoose";

const pharmacistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    pharmacy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pharmacy",
      required: true,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified", "rejected"],
      default: "unverified",
      index: true,
    },
    licenseNumber: {
      type: String,
      trim: true,
      default: "",
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Virtual for isVerified
pharmacistSchema.virtual("isVerified").get(function () {
  return this.verificationStatus === "verified";
});

// Alias for prompt field naming consistency
pharmacistSchema.virtual("pharmacyId").get(function () {
  return this.pharmacy;
});

const Pharmacist = mongoose.model("Pharmacist", pharmacistSchema);
export default Pharmacist;
