import crypto from "crypto";
import Consultation from "../models/Consultation.js";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";

const generateSessionId = () => `nc-${crypto.randomBytes(16).toString("hex")}`;

/**
 * POST /api/consultations/request
 */
export const requestConsultation = asyncHandler(async (req, res) => {
  const { appointmentId, doctorId, type } = req.body;
  const patientId = req.user._id;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    throw new ApiError(404, "Doctor not found.");
  }
  if (doctor.verificationStatus !== "verified") {
    throw new ApiError(403, "This doctor is not verified. Consultations are unavailable.");
  }

  if (appointmentId) {
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      patient: patientId,
      doctor: doctorId,
    });
    if (!appointment) {
      throw new ApiError(404, "Appointment not found or does not match.");
    }
    if (appointment.status === "cancelled" || appointment.status === "completed") {
      throw new ApiError(400, "Cannot start a consultation for a cancelled/completed appointment.");
    }
  }

  const active = await Consultation.findOne({
    patient: patientId,
    doctor: doctorId,
    status: { $in: ["pending", "accepted", "connecting", "connected"] },
  });
  if (active) {
    throw new ApiError(409, "An active consultation already exists.");
  }

  const consultation = await Consultation.create({
    appointment: appointmentId || null,
    patient: patientId,
    doctor: doctorId,
    type,
    provider: process.env.CALL_PROVIDER || "webrtc",
    sessionId: generateSessionId(),
    status: "pending",
  });

  const callConfigured = !!(process.env.WEBRTC_SIGNALING_URL || process.env.TWILIO_ACCOUNT_SID || process.env.AGORA_APP_ID);

  res.status(201).json(
    new ApiResponse(201, {
      id: consultation._id,
      sessionId: consultation.sessionId,
      type: consultation.type,
      status: consultation.status,
      provider: consultation.provider,
      signalingUrl: process.env.WEBRTC_SIGNALING_URL || null,
      callConfigured,
      note: callConfigured
        ? "Use the sessionId to connect via the signaling server."
        : "Calling service is not configured. Set WEBRTC_SIGNALING_URL or a provider credential.",
    }, "Consultation requested.")
  );
});

/**
 * POST /api/consultations/:id/accept
 */
export const acceptConsultation = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) {
    throw new ApiError(404, "Doctor profile not found.");
  }

  const consultation = await Consultation.findById(req.params.id);
  if (!consultation) {
    throw new ApiError(404, "Consultation not found.");
  }

  if (String(consultation.doctor) !== String(doctor._id)) {
    throw new ApiError(403, "You are not authorized to accept this consultation.");
  }

  if (consultation.status !== "pending") {
    throw new ApiError(400, `Cannot accept a consultation with status '${consultation.status}'.`);
  }

  consultation.status = "accepted";
  consultation.startedAt = new Date();
  await consultation.save();

  res.status(200).json(
    new ApiResponse(200, {
      id: consultation._id,
      sessionId: consultation.sessionId,
      status: consultation.status,
      signalingUrl: process.env.WEBRTC_SIGNALING_URL || null,
    }, "Consultation accepted. Connecting...")
  );
});

/**
 * GET /api/consultations/:id
 */
export const getConsultation = asyncHandler(async (req, res) => {
  const consultation = await Consultation.findById(req.params.id)
    .populate("patient", "fullName")
    .populate({ path: "doctor", populate: { path: "userId", select: "fullName" } })
    .lean();

  if (!consultation) {
    throw new ApiError(404, "Consultation not found.");
  }

  const isPatient = String(consultation.patient._id) === String(req.user._id);
  let isDoctor = false;
  if (req.user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    isDoctor = doctor && String(doctor._id) === String(consultation.doctor._id);
  }

  if (!isPatient && !isDoctor) {
    throw new ApiError(403, "You are not authorized to view this consultation.");
  }

  res.status(200).json(
    new ApiResponse(200, {
      id: consultation._id,
      appointment: consultation.appointment,
      patient: { id: consultation.patient._id, fullName: consultation.patient.fullName },
      doctor: {
        id: consultation.doctor._id,
        fullName: consultation.doctor.userId?.fullName,
        specialization: consultation.doctor.specialization,
      },
      type: consultation.type,
      provider: consultation.provider,
      sessionId: consultation.sessionId,
      status: consultation.status,
      startedAt: consultation.startedAt,
      endedAt: consultation.endedAt,
      durationSeconds: consultation.durationSeconds,
      signalingUrl: process.env.WEBRTC_SIGNALING_URL || null,
    }, "Consultation retrieved.")
  );
});

/**
 * PATCH /api/consultations/:id/end
 */
export const endConsultation = asyncHandler(async (req, res) => {
  const { notes } = req.body;
  const consultation = await Consultation.findById(req.params.id);
  if (!consultation) {
    throw new ApiError(404, "Consultation not found.");
  }

  const isPatient = String(consultation.patient) === String(req.user._id);
  let isDoctor = false;
  if (req.user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    isDoctor = doctor && String(doctor._id) === String(consultation.doctor);
  }

  if (!isPatient && !isDoctor) {
    throw new ApiError(403, "You are not authorized to end this consultation.");
  }

  if (consultation.status === "ended") {
    throw new ApiError(400, "Consultation has already ended.");
  }

  const now = new Date();
  consultation.status = "ended";
  consultation.endedAt = now;
  if (consultation.startedAt) {
    consultation.durationSeconds = Math.floor((now - consultation.startedAt) / 1000);
  }
  if (notes) consultation.notes = notes;
  await consultation.save();

  res.status(200).json(
    new ApiResponse(200, {
      id: consultation._id,
      status: consultation.status,
      endedAt: consultation.endedAt,
      durationSeconds: consultation.durationSeconds,
    }, "Consultation ended.")
  );
});
