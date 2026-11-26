import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import { config } from "dotenv";

import env, { validateEnv } from "./config/env.js";
import { connectDB } from "./config/db.js";

import { apiLimiter } from "./middleware/rateLimit.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import doctorRoutes from "./routes/doctor.routes.js";
import appointmentRoutes from "./routes/appointment.routes.js";
import consultationRoutes from "./routes/consultation.routes.js";
import medicineRoutes from "./routes/medicine.routes.js";
import pharmacyRoutes from "./routes/pharmacy.routes.js";
import inventoryRoutes from "./routes/inventory.routes.js";
import symptomRoutes from "./routes/symptom.routes.js";
import paymentRoutes from "./routes/payment.routes.js";

config();
validateEnv();

const app = express();

// Security & parsing middleware
app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// CORS — allow configured frontend origin
app.use(
  cors({
    origin: env.clientOrigin,
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Request logging in development
if (env.nodeEnv === "development") {
  app.use(morgan("dev"));
}

// Health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "NabhaCure API is running",
    timestamp: new Date().toISOString(),
  });
});

// Apply rate limiting to all API routes
app.use("/api", apiLimiter);

// Route mounts
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/consultations", consultationRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/pharmacies", pharmacyRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/symptoms", symptomRoutes);
app.use("/api/payments", paymentRoutes);

// 404 & error handling
app.use(notFound);
app.use(errorHandler);

const PORT = env.port;

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 NabhaCure API running on port ${PORT} (${env.nodeEnv})`);
      console.log(`   CORS origin: ${env.clientOrigin}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

startServer();

export default app;
