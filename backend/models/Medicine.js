import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Medicine name is required"],
      trim: true,
      index: true,
    },
    genericName: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    brandName: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    category: {
      type: String,
      trim: true,
      default: "General",
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    informationalSource: {
      type: String,
      trim: true,
      default: "",
    },
    dosageForm: {
      type: String,
      trim: true,
      default: "",
    },
    sideEffects: [{ type: String, trim: true }],
    usage: {
      type: String,
      trim: true,
      default: "",
    },
    dosage: {
      type: String,
      trim: true,
      default: "",
    },
    references: [
      {
        type: String,
        trim: true,
      },
    ],
    requiresPrescription: {
      type: Boolean,
      default: false,
    },
    isDemo: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Case-insensitive text search index across name, generic, brand, and category
medicineSchema.index({ name: "text", genericName: "text", brandName: "text", category: "text" });

const Medicine = mongoose.model("Medicine", medicineSchema);
export default Medicine;
