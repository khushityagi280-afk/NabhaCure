/**
 * Normalises a (possibly populated) appointment document into the shape the
 * client consumes. Used by the patient, doctor and public-track endpoints so
 * the frontend receives a consistent object everywhere.
 */
export function serializeAppointment(appointment) {
  if (!appointment) return null;
  const doc = typeof appointment.toObject === "function" ? appointment.toObject() : appointment;
  const doctor = doc.doctor && typeof doc.doctor === "object" ? doc.doctor : null;

  return {
    id: doc._id,
    trackingId: doc.trackingId || null,
    bookingReference: doc.bookingReference,
    date: doc.date,
    slot: doc.slot,
    consultationType: doc.consultationType,
    status: doc.status,
    paymentStatus: doc.paymentStatus,
    paymentId: doc.paymentId || null,
    amount: doc.amount ?? 0,
    patientName: doc.patientName || doc.patient?.fullName || "",
    patientPhone: doc.patientPhone || doc.patient?.phone || "",
    patientAge: doc.patientAge ?? null,
    patient: doc.patient,
    doctorId: doctor ? doctor._id : doc.doctor,
    doctorName: doctor?.userId?.fullName || null,
    specialization: doctor?.specialization || null,
    clinic: doctor?.clinicName || null,
    city: doctor?.address?.city || null,
    reason: doc.reason || "",
    createdAt: doc.createdAt,
  };
}
