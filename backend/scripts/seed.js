/**
 * NabhaCure Database Seed Script
 *
 * Inserts clearly-labeled DEMO data for local development only.
 *
 * ⚠️  WARNING:
 * - This script must NEVER run in production.
 * - Demo records are labeled with `isDemo: true` and are NOT real data.
 * - Do not include any real personal information.
 *
 * Usage:
 *   node scripts/seed.js            # CLI — connects, seeds, disconnects
 *   import { seedDemoData }         # programmatic — assumes mongoose is connected
 *
 * The script is idempotent: running it multiple times will not create duplicates.
 * Records are identified by the `isDemo: true` flag and unique demo identifiers.
 */
import mongoose from "mongoose";
import { config } from "dotenv";
import { fileURLToPath } from "url";

config();

import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Pharmacist from "../models/Pharmacist.js";
import Pharmacy from "../models/Pharmacy.js";
import Medicine from "../models/Medicine.js";
import MedicineInventory from "../models/MedicineInventory.js";
import Appointment from "../models/Appointment.js";

const DEMO_PASSWORD = "Demo@12345";

/** YYYY-MM-DD for `daysFromToday` from now (UTC), matching the booking page. */
function isoDate(daysFromToday) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromToday);
  return d.toISOString().split("T")[0];
}

/**
 * Wipe any previously-seeded demo records (identified by isDemo flag).
 * This keeps the script idempotent.
 */
async function clearDemoData() {
  const filter = { isDemo: true };
  await Appointment.deleteMany(filter);
  await MedicineInventory.deleteMany(filter);
  await Medicine.deleteMany(filter);
  await Pharmacist.deleteMany(filter);
  await Doctor.deleteMany(filter);
  await Pharmacy.deleteMany(filter);
  await User.deleteMany(filter);
  console.log("🧹 Cleared previous demo records.");
}

/**
 * Seed demo data into the CURRENTLY CONNECTED database.
 * Assumes mongoose is already connected. Does not connect or disconnect.
 */
export async function seedDemoData() {
  await clearDemoData();

  /* ------------------------------------------------------------------ *
   * 1. DEMO USERS (patients, doctors, pharmacist, admin)
   * ------------------------------------------------------------------ */
  const demoUsers = await User.create([
    {
      fullName: "Amanpreet Singh",
      email: "demo.patient@nabhacure.dev",
      phone: "+919876500001",
      passwordHash: DEMO_PASSWORD,
      role: "patient",
      preferredLanguage: "en",
      accountStatus: "active",
      isVerified: true,
      isDemo: true,
    },
    {
      fullName: "Simranjeet Kaur",
      email: "demo.patient2@nabhacure.dev",
      phone: "+919876500002",
      passwordHash: DEMO_PASSWORD,
      role: "patient",
      preferredLanguage: "hi",
      accountStatus: "active",
      isVerified: true,
      isDemo: true,
    },
    {
      fullName: "Dr. Ramesh Kumar",
      email: "demo.doctor@nabhacure.dev",
      phone: "+919876500011",
      passwordHash: DEMO_PASSWORD,
      role: "doctor",
      preferredLanguage: "en",
      accountStatus: "active",
      isVerified: true,
      isDemo: true,
    },
    {
      fullName: "Dr. Simran Kaur",
      email: "demo.doctor2@nabhacure.dev",
      phone: "+919876500012",
      passwordHash: DEMO_PASSWORD,
      role: "doctor",
      preferredLanguage: "en",
      accountStatus: "active",
      isVerified: true,
      isDemo: true,
    },
    {
      fullName: "Dr. Anil Sharma",
      email: "demo.doctor3@nabhacure.dev",
      phone: "+919876500013",
      passwordHash: DEMO_PASSWORD,
      role: "doctor",
      preferredLanguage: "en",
      accountStatus: "active",
      isVerified: true,
      isDemo: true,
    },
    {
      fullName: "Dr. Priya Verma",
      email: "demo.doctor4@nabhacure.dev",
      phone: "+919876500014",
      passwordHash: DEMO_PASSWORD,
      role: "doctor",
      preferredLanguage: "en",
      accountStatus: "active",
      isVerified: true,
      isDemo: true,
    },
    {
      fullName: "Ravinder Singh",
      email: "demo.pharmacist@nabhacure.dev",
      phone: "+919876500021",
      passwordHash: DEMO_PASSWORD,
      role: "pharmacist",
      preferredLanguage: "en",
      accountStatus: "active",
      isVerified: true,
      isDemo: true,
    },
    {
      fullName: "Demo Admin",
      email: "demo.admin@nabhacure.dev",
      passwordHash: DEMO_PASSWORD,
      role: "admin",
      preferredLanguage: "en",
      accountStatus: "active",
      isVerified: true,
      isDemo: true,
    },
  ]);
  console.log(`👥 Created ${demoUsers.length} demo users.`);

  const [patient1, patient2, docUser1, docUser2, docUser3, docUser4, pharmacistUser] = demoUsers;

  /* ------------------------------------------------------------------ *
   * 2. DEMO DOCTOR PROFILES (verified so the booking flow is testable)
   * ------------------------------------------------------------------ */
  const demoDoctors = await Doctor.create([
    {
      userId: docUser1._id,
      specialization: "General Medicine",
      qualifications: ["MBBS", "MD (General Medicine)"],
      registrationNumber: "DEMO-REG-0001",
      verificationStatus: "verified",
      clinicName: "Nabha Care Clinic",
      address: { street: "Main Market", city: "Nabha", state: "Punjab", pincode: "147201" },
      location: { type: "Point", coordinates: [76.15, 30.3739] },
      consultationTypes: ["in-person", "audio", "video"],
      consultationFee: 400,
      profileDescription:
        "Experienced general physician treating common illnesses, fever, infections and preventive care.",
      languages: ["Hindi", "English", "Punjabi"],
      rating: 4.6,
      experienceYears: 12,
      isDemo: true,
    },
    {
      userId: docUser2._id,
      specialization: "Gynecology",
      qualifications: ["MBBS", "MS (Obstetrics & Gynaecology)"],
      registrationNumber: "DEMO-REG-0002",
      verificationStatus: "verified",
      clinicName: "Kaur Women's Hospital",
      address: { street: "Leela Bhawan Road", city: "Patiala", state: "Punjab", pincode: "147001" },
      location: { type: "Point", coordinates: [76.3868, 30.3398] },
      consultationTypes: ["in-person", "video"],
      consultationFee: 600,
      profileDescription:
        "Specialist in women's health, pregnancy care and routine gynecological check-ups.",
      languages: ["Punjabi", "Hindi", "English"],
      rating: 4.8,
      experienceYears: 9,
      isDemo: true,
    },
    {
      userId: docUser3._id,
      specialization: "Cardiology",
      qualifications: ["MBBS", "MD", "DM (Cardiology)"],
      registrationNumber: "DEMO-REG-0003",
      verificationStatus: "verified",
      clinicName: "Heart Care Centre",
      address: { street: "Ferozepur Road", city: "Ludhiana", state: "Punjab", pincode: "141001" },
      location: { type: "Point", coordinates: [75.8573, 30.901] },
      consultationTypes: ["in-person", "video"],
      consultationFee: 800,
      profileDescription:
        "Senior cardiologist with expertise in hypertension, heart disease and preventive cardiology.",
      languages: ["Hindi", "English"],
      rating: 4.9,
      experienceYears: 18,
      isDemo: true,
    },
    {
      userId: docUser4._id,
      specialization: "Pediatrics",
      qualifications: ["MBBS", "MD (Pediatrics)"],
      registrationNumber: "DEMO-REG-0004",
      verificationStatus: "verified",
      clinicName: "Little Stars Clinic",
      address: { street: "Bhai Roopa Road", city: "Nabha", state: "Punjab", pincode: "147201" },
      location: { type: "Point", coordinates: [76.1521, 30.3759] },
      consultationTypes: ["in-person", "video", "audio"],
      consultationFee: 500,
      profileDescription:
        "Child health specialist for newborns, vaccinations and common childhood illnesses.",
      languages: ["Hindi", "English", "Punjabi"],
      rating: 4.7,
      experienceYears: 7,
      isDemo: true,
    },
  ]);
  console.log(`🩺 Created ${demoDoctors.length} verified demo doctors.`);

  const [doctor1, doctor2, doctor3, doctor4] = demoDoctors;

  /* ------------------------------------------------------------------ *
   * 3. DEMO PHARMACIES (verified)
   * ------------------------------------------------------------------ */
  const demoPharmacies = await Pharmacy.create([
    {
      name: "Nabha Medical Store",
      address: { street: "Main Market", city: "Nabha", state: "Punjab", pincode: "147201" },
      location: { type: "Point", coordinates: [76.1502, 30.3745] },
      phone: "+919876543210",
      email: "nabha.medical@nabhacure.dev",
      operatingHours: { open: "08:00", close: "21:00" },
      verificationStatus: "verified",
      licenseNumber: "DEMO-LIC-0001",
      isDemo: true,
    },
    {
      name: "City Care Pharmacy",
      address: { street: "Railway Road", city: "Patiala", state: "Punjab", pincode: "147001" },
      location: { type: "Point", coordinates: [76.385, 30.341] },
      phone: "+919876543211",
      email: "citycare@nabhacure.dev",
      operatingHours: { open: "00:00", close: "23:59" },
      verificationStatus: "verified",
      licenseNumber: "DEMO-LIC-0002",
      isDemo: true,
    },
  ]);
  console.log(`💊 Created ${demoPharmacies.length} verified demo pharmacies.`);

  const [pharmacy1, pharmacy2] = demoPharmacies;

  /* ------------------------------------------------------------------ *
   * 4. DEMO PHARMACIST PROFILE (verified so inventory management works)
   * ------------------------------------------------------------------ */
  const demoPharmacist = await Pharmacist.create({
    userId: pharmacistUser._id,
    pharmacy: pharmacy1._id,
    verificationStatus: "verified",
    licenseNumber: "DEMO-PHARM-0001",
    isDemo: true,
  });
  console.log(`🧑‍⚕️ Created demo pharmacist (verified): ${demoPharmacist._id}`);

  /* ------------------------------------------------------------------ *
   * 5. DEMO MEDICINES (informational reference data)
   * ------------------------------------------------------------------ */
  const demoMedicines = await Medicine.create([
    {
      name: "Paracetamol 500mg",
      genericName: "Acetaminophen",
      brandName: "DemoPara",
      category: "Fever & Pain",
      description: "Used for fever and mild to moderate pain relief.",
      usage: "Fever and mild pain relief",
      dosage: "1-2 tablets every 6 hours, max 4g/day",
      sideEffects: ["Nausea", "Rash (rare)"],
      informationalSource: "Demo dataset — not a verified medical reference.",
      dosageForm: "Tablet",
      requiresPrescription: false,
      isDemo: true,
    },
    {
      name: "Amoxicillin 250mg",
      genericName: "Amoxicillin",
      brandName: "DemoMox",
      category: "Antibiotics",
      description: "Antibiotic used for bacterial infections. Requires a prescription.",
      usage: "Bacterial infections",
      dosage: "As prescribed by doctor",
      sideEffects: ["Diarrhea", "Nausea"],
      informationalSource: "Demo dataset — not a verified medical reference.",
      dosageForm: "Capsule",
      requiresPrescription: true,
      isDemo: true,
    },
    {
      name: "Cough Syrup",
      genericName: "Dextromethorphan",
      brandName: "DemoCof",
      category: "Cold & Cough",
      description: "Symptomatic relief for dry cough.",
      usage: "Dry cough relief",
      dosage: "1 teaspoon 3 times a day",
      sideEffects: ["Drowsiness"],
      informationalSource: "Demo dataset — not a verified medical reference.",
      dosageForm: "Syrup",
      requiresPrescription: false,
      isDemo: true,
    },
    {
      name: "Metformin 500mg",
      genericName: "Metformin",
      brandName: "DemoMet",
      category: "Diabetes",
      description: "First-line oral medicine for type 2 diabetes. Requires a prescription.",
      usage: "Type 2 diabetes",
      dosage: "As prescribed",
      sideEffects: ["Stomach upset"],
      informationalSource: "Demo dataset — not a verified medical reference.",
      dosageForm: "Tablet",
      requiresPrescription: true,
      isDemo: true,
    },
    {
      name: "Amlodipine 5mg",
      genericName: "Amlodipine",
      brandName: "DemoAmlo",
      category: "Blood Pressure",
      description: "Used to treat high blood pressure. Requires a prescription.",
      usage: "High blood pressure",
      dosage: "Once daily",
      sideEffects: ["Swelling", "Dizziness"],
      informationalSource: "Demo dataset — not a verified medical reference.",
      dosageForm: "Tablet",
      requiresPrescription: true,
      isDemo: true,
    },
    {
      name: "Multivitamin Tablets",
      genericName: "Multivitamin",
      brandName: "DemoVita",
      category: "Vitamins",
      description: "General nutrition supplement.",
      usage: "General nutrition supplement",
      dosage: "1 tablet daily",
      sideEffects: [],
      informationalSource: "Demo dataset — not a verified medical reference.",
      dosageForm: "Tablet",
      requiresPrescription: false,
      isDemo: true,
    },
    {
      name: "Antacid Gel",
      genericName: "Aluminium Hydroxide",
      brandName: "DemoGel",
      category: "Digestive",
      description: "Relief for acidity and gas.",
      usage: "Acidity and gas",
      dosage: "10 ml after meals",
      sideEffects: ["Constipation"],
      informationalSource: "Demo dataset — not a verified medical reference.",
      dosageForm: "Gel",
      requiresPrescription: false,
      isDemo: true,
    },
    {
      name: "Antiseptic Cream",
      genericName: "Povidone Iodine",
      brandName: "DemoCream",
      category: "Skin Care",
      description: "Topical antiseptic for minor cuts and burns.",
      usage: "Minor cuts and burns",
      dosage: "Apply on affected area",
      sideEffects: ["Mild irritation"],
      informationalSource: "Demo dataset — not a verified medical reference.",
      dosageForm: "Cream",
      requiresPrescription: false,
      isDemo: true,
    },
  ]);
  console.log(`💊 Created ${demoMedicines.length} demo medicines.`);

  const [mPara, mAmox, mCough, mMet, mAmlo, mVita, mGel, mCream] = demoMedicines;

  /* ------------------------------------------------------------------ *
   * 6. DEMO INVENTORY — real quantities/prices so medicine search and the
   *    pharmacy directory have something to show. `isDemo` marks the rows.
   * ------------------------------------------------------------------ */
  const demoInventory = await MedicineInventory.create([
    // Nabha Medical Store
    { pharmacy: pharmacy1._id, medicine: mPara._id, stockQuantity: 120, price: 25, batchNumber: "B-1001", expiryDate: new Date("2027-06-30") },
    { pharmacy: pharmacy1._id, medicine: mAmox._id, stockQuantity: 40, price: 85, batchNumber: "B-1002", expiryDate: new Date("2026-12-31") },
    { pharmacy: pharmacy1._id, medicine: mCough._id, stockQuantity: 60, price: 80, batchNumber: "B-1003", expiryDate: new Date("2027-03-31") },
    { pharmacy: pharmacy1._id, medicine: mMet._id, stockQuantity: 8, price: 45, batchNumber: "B-1004", expiryDate: new Date("2027-01-31") },
    { pharmacy: pharmacy1._id, medicine: mAmlo._id, stockQuantity: 90, price: 60, batchNumber: "B-1005", expiryDate: new Date("2027-08-31") },
    { pharmacy: pharmacy1._id, medicine: mVita._id, stockQuantity: 150, price: 150, batchNumber: "B-1006", expiryDate: new Date("2028-01-31") },
    { pharmacy: pharmacy1._id, medicine: mGel._id, stockQuantity: 30, price: 55, batchNumber: "B-1007", expiryDate: new Date("2027-05-31") },
    { pharmacy: pharmacy1._id, medicine: mCream._id, stockQuantity: 25, price: 40, batchNumber: "B-1008", expiryDate: new Date("2027-09-30") },
    // City Care Pharmacy
    { pharmacy: pharmacy2._id, medicine: mPara._id, stockQuantity: 200, price: 24, batchNumber: "C-2001", expiryDate: new Date("2027-06-30") },
    { pharmacy: pharmacy2._id, medicine: mCough._id, stockQuantity: 45, price: 82, batchNumber: "C-2002", expiryDate: new Date("2027-03-31") },
    { pharmacy: pharmacy2._id, medicine: mAmlo._id, stockQuantity: 70, price: 58, batchNumber: "C-2003", expiryDate: new Date("2027-08-31") },
    { pharmacy: pharmacy2._id, medicine: mVita._id, stockQuantity: 100, price: 145, batchNumber: "C-2004", expiryDate: new Date("2028-01-31") },
    { pharmacy: pharmacy2._id, medicine: mCream._id, stockQuantity: 40, price: 38, batchNumber: "C-2005", expiryDate: new Date("2027-09-30") },
  ].map((row) => ({ ...row, isDemo: true })));
  console.log(`📦 Created ${demoInventory.length} demo inventory records.`);

  /* ------------------------------------------------------------------ *
   * 7. DEMO APPOINTMENTS — cover every dashboard state (pending /
   *    confirmed / cancelled). Dates are relative to today.
   * ------------------------------------------------------------------ */
  const demoAppointments = await Appointment.create([
    {
      patient: patient2._id,
      doctor: doctor1._id,
      date: isoDate(1),
      slot: "10:00",
      consultationType: "video",
      status: "pending",
      trackingId: "NC-DEMO-PENDING",
      bookingReference: "DEMO-APT-0001",
      patientName: "Simranjeet Kaur",
      patientPhone: "+919876500002",
      patientAge: 34,
      amount: 400,
      paymentStatus: "paid",
      reason: "Demo appointment awaiting doctor acceptance.",
      isDemo: true,
    },
    {
      patient: patient1._id,
      doctor: doctor1._id,
      date: isoDate(2),
      slot: "11:00",
      consultationType: "video",
      status: "confirmed",
      trackingId: "NC-DEMO-CONFIRMED",
      bookingReference: "DEMO-APT-0002",
      patientName: "Amanpreet Singh",
      patientPhone: "+919876500001",
      patientAge: 29,
      amount: 400,
      paymentStatus: "paid",
      reason: "Demo appointment accepted by the doctor.",
      isDemo: true,
    },
    {
      patient: patient1._id,
      doctor: doctor3._id,
      date: isoDate(3),
      slot: "09:00",
      consultationType: "in-person",
      status: "cancelled",
      trackingId: "NC-DEMO-CANCELLED",
      bookingReference: "DEMO-APT-0003",
      patientName: "Amanpreet Singh",
      patientPhone: "+919876500001",
      patientAge: 29,
      amount: 800,
      paymentStatus: "paid",
      reason: "Demo cancelled appointment.",
      isDemo: true,
    },
  ]);
  console.log(`📅 Created ${demoAppointments.length} demo appointments.`);

  console.log("\n========================================");
  console.log("✅ Seed complete — all records are DEMO and clearly labeled.");
  console.log("========================================");
  console.log(`   Demo password for all accounts: ${DEMO_PASSWORD}`);
  console.log("   Login emails:");
  console.log("     • demo.patient@nabhacure.dev      (patient)");
  console.log("     • demo.doctor@nabhacure.dev       (doctor, verified)");
  console.log("     • demo.pharmacist@nabhacure.dev   (pharmacist, verified)");
  console.log("     • demo.admin@nabhacure.dev        (admin)");
  console.log(`   Demo tracking IDs: NC-DEMO-PENDING, NC-DEMO-CONFIRMED, NC-DEMO-CANCELLED`);
  console.log("========================================\n");

  return {
    users: demoUsers.length,
    doctors: demoDoctors.length,
    pharmacies: demoPharmacies.length,
    medicines: demoMedicines.length,
    inventory: demoInventory.length,
    appointments: demoAppointments.length,
  };
}

/* ------------------------------------------------------------------ *
 * CLI entry point — only runs when this file is executed directly.
 * ------------------------------------------------------------------ */
const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  (async () => {
    if (process.env.NODE_ENV === "production") {
      console.error("❌ Seeding is disabled in production. Exiting.");
      process.exit(1);
    }

    const uri = process.env.MONGO_URI;
    if (!uri) {
      console.error("❌ MONGO_URI is not set. Please configure your .env file.");
      process.exit(1);
    }

    console.log(`🔌 Connecting to MongoDB: ${uri.replace(/\/\/.*@/, "//***@")}`);
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log("✅ Connected to MongoDB.");

    await seedDemoData();

    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB.");
    process.exit(0);
  })().catch((err) => {
    console.error("❌ Seed failed:", err.message);
    process.exit(1);
  });
}

export { DEMO_PASSWORD };
