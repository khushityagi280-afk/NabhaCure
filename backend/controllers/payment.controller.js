import Appointment from "../models/Appointment.js";
import Notification from "../models/Notification.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";
import { serializeAppointment } from "../utils/serializeAppointment.js";
import { createOrder, verifySignature, paymentMode } from "../services/paymentService.js";

// Look up an appointment by id or public tracking ID.
function findQuery({ appointmentId, trackingId }) {
  if (appointmentId) return { _id: appointmentId };
  if (trackingId) return { trackingId: String(trackingId).trim().toUpperCase() };
  return null;
}

async function loadPopulated(id) {
  return Appointment.findById(id)
    .populate("patient", "fullName email phone")
    .populate({ path: "doctor", populate: { path: "userId", select: "fullName" } })
    .lean();
}

/**
 * POST /api/payments/order
 * Create a payment order for an appointment. Mock mode returns a simulated
 * order id; live mode creates a real Razorpay order.
 */
export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { appointmentId, trackingId } = req.body;
  const query = findQuery({ appointmentId, trackingId });
  if (!query) throw new ApiError(400, "An appointmentId or trackingId is required.");

  const appointment = await Appointment.findOne(query);
  if (!appointment) throw new ApiError(404, "Appointment not found.");

  if (String(appointment.patient) !== String(req.user._id)) {
    throw new ApiError(403, "You are not authorized to pay for this appointment.");
  }
  if (appointment.paymentStatus === "paid") {
    throw new ApiError(400, "This appointment is already paid.");
  }
  const amount = Number(appointment.amount) || 0;
  if (amount <= 0) {
    throw new ApiError(400, "This appointment has no payable amount.");
  }

  const order = await createOrder({
    amount,
    receipt: appointment.trackingId || String(appointment._id),
    notes: { appointmentId: String(appointment._id), trackingId: appointment.trackingId || "" },
  });

  appointment.paymentOrderId = order.orderId;
  await appointment.save();

  res.status(201).json(new ApiResponse(201, order, "Payment order created."));
});

/**
 * POST /api/payments/verify
 * Verify a payment and mark the appointment paid. In mock mode any payment is
 * accepted; live mode checks the Razorpay signature.
 */
export const verifyPayment = asyncHandler(async (req, res) => {
  const { appointmentId, trackingId, orderId, paymentId, signature } = req.body;
  const query = findQuery({ appointmentId, trackingId });
  if (!query) throw new ApiError(400, "An appointmentId or trackingId is required.");

  const appointment = await Appointment.findOne(query);
  if (!appointment) throw new ApiError(404, "Appointment not found.");

  if (String(appointment.patient) !== String(req.user._id)) {
    throw new ApiError(403, "You are not authorized to pay for this appointment.");
  }
  if (appointment.paymentStatus === "paid") {
    const populated = await loadPopulated(appointment._id);
    return res.status(200).json(new ApiResponse(200, serializeAppointment(populated), "Payment already verified."));
  }

  const ok = verifySignature({
    orderId: orderId || appointment.paymentOrderId,
    paymentId,
    signature,
  });
  if (!ok) {
    throw new ApiError(400, "Payment verification failed. The signature is invalid.");
  }

  appointment.paymentStatus = "paid";
  appointment.paymentId = paymentId || "";
  await appointment.save();

  // Let the doctor know the payment came through.
  const doctor = await Appointment.findById(appointment._id).populate("doctor", "userId").lean();
  if (doctor?.doctor?.userId) {
    await Notification.create({
      userId: doctor.doctor.userId,
      title: "Payment Received",
      message: `Payment of ₹${appointment.amount} received for appointment ${appointment.trackingId}.`,
      type: "appointment",
      referenceId: appointment._id,
      referenceType: "Appointment",
    });
  }

  const populated = await loadPopulated(appointment._id);
  res.status(200).json(new ApiResponse(200, serializeAppointment(populated), "Payment verified successfully."));
});

/**
 * GET /api/payments/config
 * Tells the client which mode is active so it can either open the Razorpay
 * checkout (live) or simulate the payment (mock).
 */
export const getPaymentConfig = asyncHandler(async (_req, res) => {
  res.status(200).json(
    new ApiResponse(200, { provider: "razorpay", mode: paymentMode() }, "Payment configuration.")
  );
});
