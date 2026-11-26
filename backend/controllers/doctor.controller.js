import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";
import { haversineDistance, isValidCoordinate } from "../services/geoService.js";
import { serializeAppointment } from "../utils/serializeAppointment.js";

/**
 * GET /api/doctors
 * Public search & filter.
 */
export const getDoctors = asyncHandler(async (req, res) => {
  const { search, specialization, consultationType, city, pincode, verified } = req.query;
  const page = parseInt(req.query.page || "1", 10);
  const limit = parseInt(req.query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const query = {};
  if (specialization) query.specialization = { $regex: specialization, $options: "i" };
  if (consultationType) query.consultationTypes = consultationType;
  if (city) query["address.city"] = { $regex: city, $options: "i" };
  if (pincode) query["address.pincode"] = pincode;
  if (verified === "true") query.verificationStatus = "verified";

  if (search) {
    query.$or = [
      { specialization: { $regex: search, $options: "i" } },
      { clinicName: { $regex: search, $options: "i" } },
    ];
  }

  const [doctors, total] = await Promise.all([
    Doctor.find(query)
      .populate("userId", "fullName email profileImage isVerified")
      .sort({ rating: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Doctor.countDocuments(query),
  ]);

  const items = doctors.map((d) => ({
    id: d._id,
    fullName: d.userId?.fullName,
    email: d.userId?.email,
    profileImage: d.userId?.profileImage,
    verificationStatus: d.verificationStatus,
    isVerified: d.verificationStatus === "verified",
    specialization: d.specialization,
    qualifications: d.qualifications,
    registrationNumber: d.registrationNumber,
    experienceYears: d.experienceYears,
    clinicName: d.clinicName,
    address: d.address,
    consultationTypes: d.consultationTypes,
    consultationFee: d.consultationFee,
    languages: d.languages,
    rating: d.rating,
    profileDescription: d.profileDescription,
  }));

  res.status(200).json(
    new ApiResponse(200, {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    }, "Doctors retrieved.")
  );
});

/**
 * GET /api/doctors/:id
 */
export const getDoctorById = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id)
    .populate("userId", "fullName email profileImage isVerified")
    .lean();

  if (!doctor) {
    throw new ApiError(404, "Doctor not found.");
  }

  res.status(200).json(
    new ApiResponse(200, {
      id: doctor._id,
      fullName: doctor.userId?.fullName,
      email: doctor.userId?.email,
      profileImage: doctor.userId?.profileImage,
      verificationStatus: doctor.verificationStatus,
      isVerified: doctor.verificationStatus === "verified",
      specialization: doctor.specialization,
      qualifications: doctor.qualifications,
      registrationNumber: doctor.registrationNumber,
      experienceYears: doctor.experienceYears,
      clinicName: doctor.clinicName,
      address: doctor.address,
      location: doctor.location,
      consultationTypes: doctor.consultationTypes,
      consultationFee: doctor.consultationFee,
      languages: doctor.languages,
      rating: doctor.rating,
      profileDescription: doctor.profileDescription,
      availabilitySchedule: doctor.availabilitySchedule,
    }, "Doctor profile retrieved.")
  );
});

/**
 * GET /api/doctors/:id/availability
 */
export const getDoctorAvailability = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).select("availabilitySchedule consultationTypes").lean();
  if (!doctor) {
    throw new ApiError(404, "Doctor not found.");
  }

  res.status(200).json(
    new ApiResponse(200, {
      availabilitySchedule: doctor.availabilitySchedule || [],
      consultationTypes: doctor.consultationTypes || [],
    }, "Doctor availability retrieved.")
  );
});

/**
 * GET /api/doctors/nearby
 */
export const getNearbyDoctors = asyncHandler(async (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng);
  const maxDistanceKm = parseFloat(req.query.maxDistance || "50");
  const specialization = req.query.specialization;

  if (!isValidCoordinate(lat, lng)) {
    throw new ApiError(400, "Valid latitude and longitude are required.");
  }

  const query = {};
  if (specialization) query.specialization = { $regex: specialization, $options: "i" };

  const doctors = await Doctor.find(query)
    .populate("userId", "fullName email profileImage")
    .lean();

  const items = doctors
    .map((d) => {
      const [dLng, dLat] = d.location?.coordinates || [0, 0];
      const distanceKm = haversineDistance(lat, lng, dLat, dLng);
      return { doctor: d, distanceKm };
    })
    .filter((x) => x.distanceKm <= maxDistanceKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 50)
    .map(({ doctor: d, distanceKm }) => ({
      id: d._id,
      fullName: d.userId?.fullName,
      profileImage: d.userId?.profileImage,
      verificationStatus: d.verificationStatus,
      isVerified: d.verificationStatus === "verified",
      specialization: d.specialization,
      clinicName: d.clinicName,
      address: d.address,
      consultationTypes: d.consultationTypes,
      consultationFee: d.consultationFee,
      rating: d.rating,
      distanceKm: Math.round(distanceKm * 100) / 100,
      distanceNote: "Approximate straight-line distance, not road distance.",
    }));

  res.status(200).json(
    new ApiResponse(200, { items, count: items.length }, "Nearby doctors retrieved.")
  );
});

/* ============================================================
   DOCTOR DASHBOARD
   ============================================================ */

export const getMyDoctorProfile = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.user._id })
    .populate("userId", "fullName email profileImage preferredLanguage")
    .lean();
  if (!doctor) {
    throw new ApiError(404, "Doctor profile not found.");
  }
  res.status(200).json(new ApiResponse(200, doctor, "Doctor profile retrieved."));
});

export const getMyDoctorAppointments = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) throw new ApiError(404, "Doctor profile not found.");

  const status = req.query.status;
  const query = { doctor: doctor._id };
  if (status) query.status = status;

  const appointments = await Appointment.find(query)
    .populate("patient", "fullName email phone")
    .populate({ path: "doctor", populate: { path: "userId", select: "fullName" } })
    .sort({ date: 1, slot: 1 })
    .lean();

  res.status(200).json(
    new ApiResponse(200, appointments.map(serializeAppointment), "Appointments retrieved.")
  );
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findOne({ userId: req.user._id });
  if (!doctor) throw new ApiError(404, "Doctor profile not found.");

  const { status } = req.body;
  // Shared demo panel: any signed-in doctor can accept or reject a request,
  // even when the patient booked with a different doctor.
  const appointment = await Appointment.findOneAndUpdate(
    { _id: req.params.id },
    { status },
    { new: true, runValidators: true }
  );

  if (!appointment) {
    throw new ApiError(404, "Appointment not found.");
  }

  // Rejecting frees the slot so another patient can book it.
  if (status === "cancelled") {
    await Doctor.updateOne(
      { _id: appointment.doctor, "availabilitySchedule.date": appointment.date, "availabilitySchedule.slots.time": appointment.slot },
      { $set: { "availabilitySchedule.$[outer].slots.$[inner].isBooked": false } },
      { arrayFilters: [{ "outer.date": appointment.date }, { "inner.time": appointment.slot }] }
    );
  }

  res.status(200).json(new ApiResponse(200, appointment, "Appointment status updated."));
});

export const updateAvailability = asyncHandler(async (req, res) => {
  const { availabilitySchedule } = req.body;
  if (!Array.isArray(availabilitySchedule)) {
    throw new ApiError(400, "availabilitySchedule must be an array.");
  }

  const doctor = await Doctor.findOneAndUpdate(
    { userId: req.user._id },
    { availabilitySchedule },
    { new: true, runValidators: true }
  );

  if (!doctor) throw new ApiError(404, "Doctor profile not found.");

  res.status(200).json(new ApiResponse(200, { availabilitySchedule: doctor.availabilitySchedule }, "Availability updated."));
});
