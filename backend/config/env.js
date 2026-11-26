import { config } from "dotenv";
config();

/**
 * Centralized environment configuration with safe defaults and validation.
 */
const env = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "",
  jwtSecret: process.env.JWT_SECRET || "dev-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10),
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || "100", 10),
  // AI/LLM provider for the symptom analyser. Leave AI_API_KEY empty to run in
  // MOCK mode (rule-engine responses); set a key to switch to live calls.
  aiProvider: process.env.AI_PROVIDER || "openai",
  aiApiKey: process.env.AI_API_KEY || "",
  aiModel: process.env.AI_MODEL || "gpt-4o-mini",
  aiBaseUrl: process.env.AI_BASE_URL || "https://api.openai.com/v1",
  aiTimeoutMs: parseInt(process.env.AI_TIMEOUT_MS || "15000", 10),
  aiMaxTokens: parseInt(process.env.AI_MAX_TOKENS || "2048", 10),
  // Payment gateway (Razorpay). Leave the keys empty to run in MOCK mode —
  // orders are simulated and no real money moves.
  paymentProvider: process.env.PAYMENT_PROVIDER || "razorpay",
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || "",
  razorpayBaseUrl: process.env.RAZORPAY_BASE_URL || "https://api.razorpay.com/v1",
  paymentCurrency: process.env.PAYMENT_CURRENCY || "INR",
};

/**
 * Validate required environment variables at startup.
 */
export function validateEnv() {
  const missing = [];
  if (!env.mongoUri) missing.push("MONGO_URI");
  if (env.jwtSecret === "dev-secret-change-me" && env.nodeEnv === "production") {
    missing.push("JWT_SECRET (must be set in production)");
  }
  if (missing.length > 0) {
    console.warn(`⚠️  Missing/unsafe env vars: ${missing.join(", ")}`);
  }
  return missing;
}

export default env;
