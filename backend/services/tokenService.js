import jwt from "jsonwebtoken";

/**
 * Generate a signed JWT for a user.
 * @param {string} userId
 * @returns {string} token
 */
export function generateToken(userId) {
  const secret = process.env.JWT_SECRET || "dev-secret-change-me";
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign({ userId }, secret, { expiresIn });
}

/**
 * Verify and decode a JWT.
 * @param {string} token
 * @returns {object} decoded payload
 */
export function verifyToken(token) {
  const secret = process.env.JWT_SECRET || "dev-secret-change-me";
  return jwt.verify(token, secret);
}

export default { generateToken, verifyToken };
