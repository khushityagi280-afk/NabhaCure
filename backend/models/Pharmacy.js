import mongoose from "mongoose";

const pharmacySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Pharmacy name is required"],
      trim: true,
      index: true,
    },
    address: {
      street: { type: String, trim: true },
      city: { type: String, trim: true, index: true },
      state: { type: String, trim: true },
      pincode: { type: String, trim: true, index: true },
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
      },
    },
    phone: { type: String, trim: true, default: "" },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      validate: {
        validator: (v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        message: "Invalid email format",
      },
    },
    operatingHours: {
      open: { type: String, default: "08:00" },
      close: { type: String, default: "21:00" },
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

pharmacySchema.index({ location: "2dsphere" });
pharmacySchema.index({ name: "text", "address.city": "text" });

// Virtual for isVerified
pharmacySchema.virtual("isVerified").get(function () {
  return this.verificationStatus === "verified";
});

const Pharmacy = mongoose.model("Pharmacy", pharmacySchema);
export default Pharmacy;
