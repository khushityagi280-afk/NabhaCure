import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import Notification from "../models/Notification.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";
import { serializeAppointment } from "../utils/serializeAppointment.js";

// e.g. NC20261015-4F9K2 — public reference shown on the receipt.
function generateTrackingId() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `NC${stamp}-${rand}`;
}

/**
 * POST /api/appointments
 */
export const createAppointment = asyncHandler(async (req, res) => {
  const { doctorId, date, slot, consultationType, reason } = req.body;
  const { patientName, patientPhone, patientAge, amount } = req.body;
  const patientId = req.user._id;

  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    throw new ApiError(404, "Doctor not found.");
  }

  if (doctor.verificationStatus !== "verified") {
    throw new ApiError(403, "This doctor is not verified. Appointments are unavailable.");
  }

  if (!doctor.consultationTypes.includes(consultationType)) {
    throw new ApiError(400, `Doctor does not offer ${consultationType} consultations.`);
  }

  // Check the doctor's availability schedule
  const daySlots = doctor.availabilitySchedule?.find((d) => d.date === date);
  if (daySlots) {
    const slotObj = daySlots.slots.find((s) => s.time === slot);
    if (!slotObj) {
      throw new ApiError(400, "Selected time slot is not available.");
    }
    if (slotObj.isBooked) {
      throw new ApiError(409, "This time slot is already booked.");
    }
  }

  const appointment = await Appointment.create({
    patient: patientId,
    doctor: doctorId,
    date,
    slot,
    consultationType,
    reason: reason || "",
    trackingId: generateTrackingId(),
    patientName: patientName || req.user.fullName || "",
    patientPhone: patientPhone || req.user.phone || "",
    patientAge: patientAge ?? null,
    amount: Number(amount) || 0,
    // A new booking is a request — the doctor accepts it before a call is allowed.
    status: "pending",
    // Payment is collected on the receipt page via the payment API.
    paymentStatus: "pending",
  });

  // Mark slot as booked
  if (daySlots) {
    await Doctor.updateOne(
      { _id: doctorId, "availabilitySchedule.date": date, "availabilitySchedule.slots.time": slot },
      { $set: { "availabilitySchedule.$[outer].slots.$[inner].isBooked": true } },
      { arrayFilters: [{ "outer.date": date }, { "inner.time": slot }] }
    );
  }

  // Notify doctor
  await Notification.create({
    userId: doctor.userId,
    title: "New Appointment",
    message: `${req.user.fullName} booked an appointment for ${date} at ${slot}.`,
    type: "appointment",
    referenceId: appointment._id,
    referenceType: "Appointment",
  });

  const populated = await Appointment.findById(appointment._id)
    .populate("patient", "fullName email phone")
    .populate({ path: "doctor", populate: { path: "userId", select: "fullName" } })
    .lean();

  res.status(201).json(
    new ApiResponse(201, serializeAppointment(populated), "Appointment booked successfully.")
  );
});

/**
 * GET /api/appointments/my
 */
export const getMyAppointments = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const query = {};

  if (req.user.role === "patient") {
    query.patient = req.user._id;
  } else if (req.user.role === "doctor") {
    // The doctor dashboard is a shared demo panel: with ?scope=all every doctor
    // sees all requests (each card shows the doctor the patient booked with).
    if (req.query.scope !== "all") {
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor) {
        return res.status(200).json(new ApiResponse(200, { items: [] }, "No appointments."));
      }
      query.doctor = doctor._id;
    }
  } else {
    query.patient = req.user._id;
  }

  if (status) query.status = status;

  const appointments = await Appointment.find(query)
    .populate("patient", "fullName email phone")
    .populate({ path: "doctor", populate: { path: "userId", select: "fullName" } })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json(
    new ApiResponse(200, { items: appointments.map(serializeAppointment) }, "Appointments retrieved.")
  );
});

/**
 * GET /api/appointments/track/:ref
 * Public endpoint — look up an appointment by tracking ID or booking reference
 * without logging in (used by /track and the receipt page).
 */
export const trackAppointment = asyncHandler(async (req, res) => {
  const ref = String(req.params.ref || "").trim();
  if (!ref) {
    throw new ApiError(400, "A tracking ID is required.");
  }

  const appointment = await Appointment.findOne({
    $or: [{ trackingId: ref }, { trackingId: ref.toUpperCase() }, { bookingReference: ref }],
  })
    .populate("patient", "fullName email phone")
    .populate({ path: "doctor", populate: { path: "userId", select: "fullName" } })
    .lean();

  if (!appointment) {
    throw new ApiError(404, "No appointment found for this tracking ID.");
  }

  res.status(200).json(new ApiResponse(200, serializeAppointment(appointment), "Appointment retrieved."));
});

/**
 * GET /api/appointments/:id
 */
export const getAppointmentById = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate("patient", "fullName email phone")
    .populate({ path: "doctor", populate: { path: "userId", select: "fullName" } })
    .lean();

  if (!appointment) {
    throw new ApiError(404, "Appointment not found.");
  }

  const isPatient = String(appointment.patient._id) === String(req.user._id);
  let isDoctor = false;
  if (req.user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    isDoctor = doctor && String(doctor._id) === String(appointment.doctor._id);
  }

  if (!isPatient && !isDoctor) {
    throw new ApiError(403, "You are not authorized to view this appointment.");
  }

  res.status(200).json(new ApiResponse(200, appointment, "Appointment retrieved."));
});

/**
 * PATCH /api/appointments/:id/cancel
 */
export const cancelAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    throw new ApiError(404, "Appointment not found.");
  }

  const isPatient = String(appointment.patient) === String(req.user._id);
  let isDoctor = false;
  if (req.user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    isDoctor = doctor && String(doctor._id) === String(appointment.doctor);
  }

  if (!isPatient && !isDoctor) {
    throw new ApiError(403, "You are not authorized to cancel this appointment.");
  }

  if (appointment.status === "cancelled" || appointment.status === "completed") {
    throw new ApiError(400, `Cannot cancel an appointment with status '${appointment.status}'.`);
  }

  appointment.status = "cancelled";
  await appointment.save();

  // Free the slot
  await Doctor.updateOne(
    { _id: appointment.doctor, "availabilitySchedule.date": appointment.date, "availabilitySchedule.slots.time": appointment.slot },
    { $set: { "availabilitySchedule.$[outer].slots.$[inner].isBooked": false } },
    { arrayFilters: [{ "outer.date": appointment.date }, { "inner.time": appointment.slot }] }
  );

  res.status(200).json(
    new ApiResponse(200, { id: appointment._id, status: appointment.status }, "Appointment cancelled.")
  );
});

/**
 * PATCH /api/appointments/:id/reschedule
 */
export const rescheduleAppointment = asyncHandler(async (req, res) => {
  const { date, slot } = req.body;
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    throw new ApiError(404, "Appointment not found.");
  }

  const isPatient = String(appointment.patient) === String(req.user._id);
  let isDoctor = false;
  if (req.user.role === "doctor") {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    isDoctor = doctor && String(doctor._id) === String(appointment.doctor);
  }

  if (!isPatient && !isDoctor) {
    throw new ApiError(403, "You are not authorized to reschedule this appointment.");
  }

  if (appointment.status === "completed" || appointment.status === "cancelled") {
    throw new ApiError(400, `Cannot reschedule an appointment with status '${appointment.status}'.`);
  }

  const oldDate = appointment.date;
  const oldSlot = appointment.slot;

  // Free old slot
  await Doctor.updateOne(
    { _id: appointment.doctor, "availabilitySchedule.date": oldDate, "availabilitySchedule.slots.time": oldSlot },
    { $set: { "availabilitySchedule.$[outer].slots.$[inner].isBooked": false } },
    { arrayFilters: [{ "outer.date": oldDate }, { "inner.time": oldSlot }] }
  );

  appointment.date = date || appointment.date;
  appointment.slot = slot || appointment.slot;
  try {
    await appointment.save();
  } catch (err) {
    // Restore old slot booking if save fails
    await Doctor.updateOne(
      { _id: appointment.doctor, "availabilitySchedule.date": oldDate, "availabilitySchedule.slots.time": oldSlot },
      { $set: { "availabilitySchedule.$[outer].slots.$[inner].isBooked": true } },
      { arrayFilters: [{ "outer.date": oldDate }, { "inner.time": oldSlot }] }
    );
    throw err;
  }

  // Book new slot
  await Doctor.updateOne(
    { _id: appointment.doctor, "availabilitySchedule.date": appointment.date, "availabilitySchedule.slots.time": appointment.slot },
    { $set: { "availabilitySchedule.$[outer].slots.$[inner].isBooked": true } },
    { arrayFilters: [{ "outer.date": appointment.date }, { "inner.time": appointment.slot }] }
  );

  res.status(200).json(
    new ApiResponse(200, {
      id: appointment._id,
      date: appointment.date,
      slot: appointment.slot,
      status: appointment.status,
    }, "Appointment rescheduled.")
  );
});
