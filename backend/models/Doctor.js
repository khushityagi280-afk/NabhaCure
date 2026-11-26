import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    specialization: {
      type: String,
      required: [true, "Specialization is required"],
      trim: true,
      index: true,
    },
    qualifications: [
      {
        type: String,
        trim: true,
      },
    ],
    registrationNumber: {
      type: String,
      trim: true,
      default: "",
    },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified", "rejected"],
      default: "unverified",
      index: true,
    },
    clinicName: {
      type: String,
      trim: true,
      default: "",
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
    consultationTypes: [
      {
        type: String,
        enum: ["in-person", "audio", "video"],
      },
    ],
    consultationFee: {
      type: Number,
      min: 0,
      default: 0,
    },
    availabilitySchedule: [
      {
        date: { type: String, required: true }, // YYYY-MM-DD
        slots: [
          {
            time: { type: String, required: true }, // HH:mm
            isBooked: { type: Boolean, default: false },
          },
        ],
      },
    ],
    profileDescription: { type: String, trim: true, default: "" },
    languages: [{ type: String, trim: true }],
    rating: { type: Number, min: 0, max: 5, default: 0 },
    experienceYears: {
      type: Number,
      min: 0,
      default: 0,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Geospatial index for location-based queries
doctorSchema.index({ location: "2dsphere" });

// Virtual to quickly check if doctor is verified
doctorSchema.virtual("isVerified").get(function () {
  return this.verificationStatus === "verified";
});

const Doctor = mongoose.model("Doctor", doctorSchema);
export default Doctor;
