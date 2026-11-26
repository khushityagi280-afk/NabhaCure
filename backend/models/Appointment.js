import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      index: true,
    },
    slot: {
      type: String,
      required: [true, "Time slot is required"],
    },
    startTime: {
      type: String,
      trim: true,
      default: "",
    },
    endTime: {
      type: String,
      trim: true,
      default: "",
    },
    consultationType: {
      type: String,
      enum: ["in-person", "audio", "video"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled", "no-show"],
      default: "pending",
      index: true,
    },
    bookingReference: {
      type: String,
      unique: true,
      default: () => `APT-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    },
    // Public shareable reference used by the /track and receipt pages.
    trackingId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    // Patient details captured at booking time (also printed on the receipt).
    patientName: {
      type: String,
      trim: true,
      default: "",
    },
    patientPhone: {
      type: String,
      trim: true,
      default: "",
    },
    patientAge: {
      type: Number,
      min: 0,
      max: 120,
      default: null,
    },
    // Consultation fee snapshot and payment state.
    amount: {
      type: Number,
      min: 0,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
    },
    // Razorpay references (set when a payment order is created / verified).
    paymentOrderId: {
      type: String,
      trim: true,
      default: "",
    },
    paymentId: {
      type: String,
      trim: true,
      default: "",
    },
    reason: {
      type: String,
      trim: true,
      default: "",
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
    patientNotes: {
      type: String,
      trim: true,
      default: "",
    },
    prescription: {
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

// Prevent double-booking: one appointment per doctor+date+slot
appointmentSchema.index({ doctor: 1, date: 1, slot: 1 }, { unique: true });
// Composite indexes for efficient queries
appointmentSchema.index({ doctor: 1, date: 1, status: 1 });
appointmentSchema.index({ patient: 1, date: 1, status: 1 });
appointmentSchema.index({ patient: 1, date: 1 });

const Appointment = mongoose.model("Appointment", appointmentSchema);
export default Appointment;
