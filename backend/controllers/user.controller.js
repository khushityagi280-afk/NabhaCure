import User from "../models/User.js";
import SymptomAssessment from "../models/SymptomAssessment.js";
import Notification from "../models/Notification.js";
import { ApiError, ApiResponse, asyncHandler } from "../utils/ApiResponse.js";

/**
 * GET /api/users/me
 */
export const getMyProfile = asyncHandler(async (req, res) => {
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
      profileImage: user.profileImage,
      createdAt: user.createdAt,
    }, "Profile retrieved.")
  );
});

/**
 * PATCH /api/users/me
 */
export const updateMyProfile = asyncHandler(async (req, res) => {
  const { fullName, email, phone, preferredLanguage, profileImage } = req.body;
  const user = req.user;

  if (email && email !== user.email) {
    const dup = await User.findOne({ email, _id: { $ne: user._id } });
    if (dup) throw new ApiError(409, "Email is already in use.");
    user.email = email;
  }
  if (phone && phone !== user.phone) {
    const dup = await User.findOne({ phone, _id: { $ne: user._id } });
    if (dup) throw new ApiError(409, "Phone number is already in use.");
    user.phone = phone;
  }

  if (fullName) user.fullName = fullName;
  if (preferredLanguage) user.preferredLanguage = preferredLanguage;
  if (profileImage !== undefined) user.profileImage = profileImage;

  await user.save();

  res.status(200).json(
    new ApiResponse(200, {
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      preferredLanguage: user.preferredLanguage,
      profileImage: user.profileImage,
    }, "Profile updated.")
  );
});

/**
 * GET /api/users/me/symptom-history
 */
export const getMySymptomHistory = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page || "1", 10);
  const limit = parseInt(req.query.limit || "20", 10);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    SymptomAssessment.find({ patient: req.user._id, consented: true })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    SymptomAssessment.countDocuments({ patient: req.user._id, consented: true }),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      items,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    }, "Symptom history retrieved.")
  );
});

/**
 * GET /api/users/me/notifications
 */
export const getMyNotifications = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page || "1", 10);
  const limit = parseInt(req.query.limit || "20", 10);
  const skip = (page - 1) * limit;
  const unreadOnly = req.query.unread === "true";

  const query = { userId: req.user._id };
  if (unreadOnly) query.isRead = false;

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(query),
    Notification.countDocuments({ userId: req.user._id, isRead: false }),
  ]);

  res.status(200).json(
    new ApiResponse(200, {
      items,
      unreadCount,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    }, "Notifications retrieved.")
  );
});

/**
 * PATCH /api/users/me/notifications/:id/read
 */
export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notification) {
    throw new ApiError(404, "Notification not found.");
  }
  res.status(200).json(new ApiResponse(200, notification, "Notification marked as read."));
});

/**
 * PATCH /api/users/me/notifications/read-all
 */
export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true });
  res.status(200).json(new ApiResponse(200, null, "All notifications marked as read."));
});

/**
 * DELETE /api/users/me
 */
export const deleteMyAccount = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  await SymptomAssessment.deleteMany({ patient: userId });
  await Notification.deleteMany({ userId });
  await User.findByIdAndDelete(userId);

  res.status(200).json(new ApiResponse(200, null, "Account and personal data deleted."));
});
