import mongoose from "mongoose";

const symptomAssessmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    symptoms: {
      type: String,
      required: [true, "Symptoms text is required"],
      trim: true,
    },
    language: {
      type: String,
      enum: ["en", "hi", "pa"],
      default: "en",
    },
    inputLanguage: {
      type: String,
      enum: ["en", "hi", "pa"],
      default: "en",
    },
    responseLanguage: {
      type: String,
      enum: ["en", "hi", "pa"],
      default: "en",
    },
    result: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    guidance: {
      type: String,
      trim: true,
      default: "",
    },
    urgency: {
      type: String,
      enum: ["low", "medium", "high"],
      required: true,
      index: true,
    },
    ruleSetVersion: {
      type: String,
      trim: true,
      default: "1.0.0",
    },
    consented: {
      type: Boolean,
      default: false,
    },
    consentToSave: {
      type: Boolean,
      default: false,
    },
    isGuest: {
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

symptomAssessmentSchema.index({ patient: 1, createdAt: -1 });

// Privacy: never expose identifiable guest health info
symptomAssessmentSchema.methods.toSafeJSON = function () {
  const obj = this.toObject();
  if (obj.isGuest) {
    delete obj.patient;
  }
  return obj;
};

const SymptomAssessment = mongoose.model("SymptomAssessment", symptomAssessmentSchema);
export default SymptomAssessment;
