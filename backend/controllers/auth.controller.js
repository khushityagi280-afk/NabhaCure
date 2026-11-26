import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Pharmacist from "../models/Pharmacist.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";
import { generateToken } from "../services/tokenService.js";

/**
 * POST /api/auth/signup
 */
export const signup = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password, role = "patient", preferredLanguage } = req.body;

  // At least one identifier required
  if (!email && !phone) {
    throw new ApiError(400, "Either email or phone number is required.");
  }

  // Check for duplicate account (email or phone)
  const orConditions = [];
  if (email) orConditions.push({ email });
  if (phone) orConditions.push({ phone });

  const existing = await User.findOne({ $or: orConditions });
  if (existing) {
    throw new ApiError(409, "An account with this email or phone already exists.");
  }

  // Disallow admin self-signup
  const safeRole = role === "admin" ? "patient" : role;

  const user = await User.create({
    fullName,
    email: email || undefined,
    phone: phone || undefined,
    passwordHash: password,
    role: safeRole,
    preferredLanguage: preferredLanguage || "en",
  });

  // Create associated doctor/pharmacist profile stub
  if (safeRole === "doctor") {
    await Doctor.create({
      userId: user._id,
      specialization: "General Physician",
      consultationTypes: ["in-person", "audio", "video"],
    });
  } else if (safeRole === "pharmacist") {
    const { default: Pharmacy } = await import("../models/Pharmacy.js");
    const pharmacy = await Pharmacy.create({ name: `${fullName}'s Pharmacy` });
    await Pharmacist.create({ userId: user._id, pharmacy: pharmacy._id });
  }

  const token = generateToken(user._id);

  res.status(201).json(
    new ApiResponse(201, {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
        isVerified: user.isVerified,
      },
      token,
    }, "Account created successfully.")
  );
});

/**
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, phone, password } = req.body;

  if (!email && !phone) {
    throw new ApiError(400, "Either email or phone is required.");
  }

  const query = {};
  if (email) query.email = email;
  if (phone) query.phone = phone;

  const user = await User.findOne(query).select("+passwordHash");
  if (!user) {
    throw new ApiError(401, "Invalid credentials.");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials.");
  }

  if (user.accountStatus !== "active") {
    throw new ApiError(403, "Your account is not active.");
  }

  const token = generateToken(user._id);

  res.status(200).json(
    new ApiResponse(200, {
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
        isVerified: user.isVerified,
      },
      token,
    }, "Login successful.")
  );
});

/**
 * GET /api/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  const user = req.user;
  res.status(200).json(
    new ApiResponse(200, {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      preferredLanguage: user.preferredLanguage,
      isVerified: user.isVerified,
      accountStatus: user.accountStatus,
      createdAt: user.createdAt,
    }, "User profile retrieved.")
  );
});

/**
 * POST /api/auth/logout
 */
export const logout = asyncHandler(async (_req, res) => {
  res.status(200).json(
    new ApiResponse(200, null, "Logged out successfully. Please discard your token on the client side.")
  );
});
