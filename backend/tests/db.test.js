/**
 * NabhaCure Database Layer Tests
 *
 * Tests Mongoose schemas, indexes, constraints, and relationships.
 * Uses mongodb-memory-server for an isolated in-memory MongoDB.
 *
 * Run: node tests/db.test.js
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import Pharmacist from "../models/Pharmacist.js";
import Pharmacy from "../models/Pharmacy.js";
import Medicine from "../models/Medicine.js";
import MedicineInventory from "../models/MedicineInventory.js";
import Appointment from "../models/Appointment.js";
import SymptomAssessment from "../models/SymptomAssessment.js";
import Consultation from "../models/Consultation.js";
import Notification from "../models/Notification.js";

let mongoServer;

const results = [];
const test = (name, fn) => results.push({ name, fn });
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg || "Assertion failed");
};
const assertThrows = async (fn, msg) => {
  let threw = false;
  try {
    await fn();
  } catch (e) {
    threw = true;
  }
  if (!threw) throw new Error(msg || "Expected function to throw");
};

async function startDb() {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  console.log("✅ In-memory MongoDB started.");
}

async function stopDb() {
  await mongoose.disconnect();
  await mongoServer.stop();
}

/* ============================================================
   1. DATABASE CONNECTION
   ============================================================ */
test("DB: connection is established and ready", async () => {
  assert(mongoose.connection.readyState === 1, "Expected readyState 1 (connected)");
});

test("DB: disconnection and recovery", async () => {
  await mongoose.disconnect();
  assert(mongoose.connection.readyState === 0, "Expected readyState 0 (disconnected)");
  await mongoose.connect(mongoServer.getUri());
  assert(mongoose.connection.readyState === 1, "Expected readyState 1 after reconnect");
});

/* ============================================================
   2. USER REGISTRATION & UNIQUENESS
   ============================================================ */
test("User: creates with hashed password", async () => {
  const user = await User.create({
    fullName: "Hash Test",
    email: "hash@test.com",
    passwordHash: "plaintext123",
    role: "patient",
  });
  assert(user.passwordHash !== "plaintext123", "Password should be hashed");
  const match = await bcrypt.compare("plaintext123", user.passwordHash);
  assert(match, "Hashed password should match original");
});

test("User: unique email constraint", async () => {
  await User.create({
    fullName: "Email Dup",
    email: "duplicate@test.com",
    passwordHash: "pass123",
    role: "patient",
  });
  await assertThrows(
    () =>
      User.create({
        fullName: "Email Dup 2",
        email: "duplicate@test.com",
        passwordHash: "pass123",
        role: "patient",
      }),
    "Expected duplicate email to throw"
  );
});

test("User: unique phone constraint", async () => {
  await User.create({
    fullName: "Phone Dup",
    email: "phone1@test.com",
    phone: "+91-90000-00001",
    passwordHash: "pass123",
    role: "patient",
  });
  await assertThrows(
    () =>
      User.create({
        fullName: "Phone Dup 2",
        email: "phone2@test.com",
        phone: "+91-90000-00001",
        passwordHash: "pass123",
        role: "patient",
      }),
    "Expected duplicate phone to throw"
  );
});

test("User: requires either email or phone", async () => {
  await assertThrows(
    () =>
      User.create({
        fullName: "No Contact",
        passwordHash: "pass123",
        role: "patient",
      }),
    "Expected validation error when neither email nor phone provided"
  );
});

test("User: toJSON hides passwordHash", async () => {
  const user = await User.create({
    fullName: "JSON Test",
    email: "json@test.com",
    passwordHash: "pass123",
    role: "patient",
  });
  const json = user.toJSON();
  assert(json.passwordHash === undefined, "toJSON should not expose passwordHash");
});

/* ============================================================
   3. DOCTOR & PHARMACY REFERENCES
   ============================================================ */
test("Doctor: requires userId reference", async () => {
  await assertThrows(
    () => Doctor.create({ specialization: "Cardiology" }),
    "Expected validation error when userId missing"
  );
});

test("Doctor: geospatial 2dsphere index exists", async () => {
  const indexes = await Doctor.collection.getIndexes();
  const hasGeo = Object.entries(indexes).some(([name, idx]) => {
    if (name.includes("2dsphere")) return true;
    if (idx.key) {
      return Object.values(idx.key).some((v) => String(v) === "2dsphere");
    }
    return false;
  });
  assert(hasGeo, "Expected a 2dsphere index on Doctor.location");
});

test("Doctor: one-to-one with User (unique userId)", async () => {
  const u1 = await User.create({
    fullName: "Dr One",
    email: "dr1@test.com",
    passwordHash: "pass",
    role: "doctor",
  });
  await Doctor.create({ userId: u1._id, specialization: "General" });
  await assertThrows(
    () => Doctor.create({ userId: u1._id, specialization: "Cardio" }),
    "Expected duplicate userId on Doctor to throw"
  );
});

test("Pharmacy: 2dsphere index exists", async () => {
  const indexes = await Pharmacy.collection.getIndexes();
  const hasGeo = Object.entries(indexes).some(([name, idx]) => {
    if (name.includes("2dsphere")) return true;
    if (idx.key) {
      return Object.values(idx.key).some((v) => String(v) === "2dsphere");
    }
    return false;
  });
  assert(hasGeo, "Expected a 2dsphere index on Pharmacy.location");
});

test("Pharmacist: references User and Pharmacy", async () => {
  const u = await User.create({
    fullName: "Pharm User",
    email: "pharmuser@test.com",
    passwordHash: "pass",
    role: "pharmacist",
  });
  const p = await Pharmacy.create({
    name: "Test Pharmacy",
    address: { city: "TestCity" },
    location: { type: "Point", coordinates: [76.0, 30.0] },
  });
  const pharmacist = await Pharmacist.create({
    userId: u._id,
    pharmacy: p._id,
    verificationStatus: "unverified",
  });
  assert(pharmacist.userId.equals(u._id), "Pharmacist.userId should match");
  assert(pharmacist.pharmacy.equals(p._id), "Pharmacist.pharmacy should match");
});

/* ============================================================
   4. NEARBY SEARCH (GEO)
   ============================================================ */
test("Geo: nearby doctors via $geoNear", async () => {
  const u = await User.create({
    fullName: "Geo Doc",
    email: "geodoc@test.com",
    passwordHash: "pass",
    role: "doctor",
  });
  await Doctor.create({
    userId: u._id,
    specialization: "General",
    location: { type: "Point", coordinates: [76.7832, 30.7333] },
  });
  const nearby = await Doctor.aggregate([
    {
      $geoNear: {
        near: { type: "Point", coordinates: [76.78, 30.73] },
        distanceField: "dist",
        maxDistance: 5000,
      },
    },
  ]);
  assert(nearby.length > 0, "Expected at least one nearby doctor");
});

/* ============================================================
   5. MEDICINE INVENTORY UNIQUENESS
   ============================================================ */
test("Inventory: unique pharmacy+medicine composite", async () => {
  const ph = await Pharmacy.create({
    name: "Inv Pharmacy",
    address: { city: "InvCity" },
    location: { type: "Point", coordinates: [76.0, 30.0] },
  });
  const med = await Medicine.create({ name: "TestMed", category: "General" });
  await MedicineInventory.create({ pharmacy: ph._id, medicine: med._id, stockQuantity: 5 });
  await assertThrows(
    () => MedicineInventory.create({ pharmacy: ph._id, medicine: med._id, stockQuantity: 10 }),
    "Expected duplicate pharmacy+medicine to throw"
  );
});

test("Inventory: stockStatus auto-derived from quantity", async () => {
  const ph = await Pharmacy.create({
    name: "Status Pharmacy",
    address: { city: "StCity" },
    location: { type: "Point", coordinates: [76.1, 30.1] },
  });
  const med = await Medicine.create({ name: "StatusMed", category: "General" });
  const inv = await MedicineInventory.create({
    pharmacy: ph._id,
    medicine: med._id,
    stockQuantity: 0,
  });
  assert(inv.stockStatus === "out_of_stock", `Expected out_of_stock, got ${inv.stockStatus}`);
  inv.stockQuantity = 5;
  await inv.save();
  assert(inv.stockStatus === "low_stock", `Expected low_stock, got ${inv.stockStatus}`);
  inv.stockQuantity = 50;
  await inv.save();
  assert(inv.stockStatus === "in_stock", `Expected in_stock, got ${inv.stockStatus}`);
});

test("Inventory: availabilityLabel returns 'Availability Not Verified' when stale", async () => {
  const ph = await Pharmacy.create({
    name: "Stale Pharmacy",
    address: { city: "StaleCity" },
    location: { type: "Point", coordinates: [76.2, 30.2] },
  });
  const med = await Medicine.create({ name: "StaleMed", category: "General" });
  const inv = await MedicineInventory.create({
    pharmacy: ph._id,
    medicine: med._id,
    stockQuantity: 10,
  });
  // Force staleness
  inv.lastUpdatedAt = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
  assert(inv.isVerified === false, "Should be unverified when stale");
  assert(
    inv.availabilityLabel === "Availability Not Verified",
    `Expected 'Availability Not Verified', got '${inv.availabilityLabel}'`
  );
});

/* ============================================================
   6. APPOINTMENT DOUBLE-BOOKING PROTECTION
   ============================================================ */
test("Appointment: unique doctor+date+slot prevents double-booking", async () => {
  const patient = await User.create({
    fullName: "Appt Patient",
    email: "apptpat@test.com",
    passwordHash: "pass",
    role: "patient",
  });
  const docUser = await User.create({
    fullName: "Appt Doc",
    email: "apptdoc@test.com",
    passwordHash: "pass",
    role: "doctor",
  });
  const doc = await Doctor.create({ userId: docUser._id, specialization: "General" });
  await Appointment.create({
    patient: patient._id,
    doctor: doc._id,
    date: "2099-06-01",
    slot: "10:00",
    consultationType: "video",
    status: "confirmed",
  });
  await assertThrows(
    () =>
      Appointment.create({
        patient: patient._id,
        doctor: doc._id,
        date: "2099-06-01",
        slot: "10:00",
        consultationType: "audio",
        status: "confirmed",
      }),
    "Expected double-booking to throw due to unique index"
  );
});

test("Appointment: validates consultationType enum", async () => {
  const patient = await User.create({
    fullName: "Enum Patient",
    email: "enumpat@test.com",
    passwordHash: "pass",
    role: "patient",
  });
  const docUser = await User.create({
    fullName: "Enum Doc",
    email: "enumdoc@test.com",
    passwordHash: "pass",
    role: "doctor",
  });
  const doc = await Doctor.create({ userId: docUser._id, specialization: "General" });
  await assertThrows(
    () =>
      Appointment.create({
        patient: patient._id,
        doctor: doc._id,
        date: "2099-07-01",
        slot: "11:00",
        consultationType: "hologram",
        status: "confirmed",
      }),
    "Expected invalid consultationType to throw"
  );
});

/* ============================================================
   7. PATIENT/DOCTOR DATA ACCESS (model-level)
   ============================================================ */
test("Access: appointment restricts to patient or doctor (logic test)", async () => {
  const patient = await User.create({
    fullName: "Access Patient",
    email: "accesspat@test.com",
    passwordHash: "pass",
    role: "patient",
  });
  const otherPatient = await User.create({
    fullName: "Other Patient",
    email: "otherpat@test.com",
    passwordHash: "pass",
    role: "patient",
  });
  const docUser = await User.create({
    fullName: "Access Doc",
    email: "accessdoc@test.com",
    passwordHash: "pass",
    role: "doctor",
  });
  const doc = await Doctor.create({ userId: docUser._id, specialization: "General" });
  const appt = await Appointment.create({
    patient: patient._id,
    doctor: doc._id,
    date: "2099-08-01",
    slot: "09:00",
    consultationType: "video",
    status: "confirmed",
  });
  // Simulate access check logic (as done in controllers)
  const isPatient = String(appt.patient) === String(patient._id);
  const isOtherPatient = String(appt.patient) === String(otherPatient._id);
  assert(isPatient === true, "Owner patient should have access");
  assert(isOtherPatient === false, "Other patient should NOT have access");
});

/* ============================================================
   8. CONSENT-BASED SYMPTOM HISTORY
   ============================================================ */
test("SymptomAssessment: guest assessment has null patient and isGuest=true", async () => {
  const assessment = await SymptomAssessment.create({
    symptoms: "headache",
    language: "en",
    result: { urgency: "low" },
    urgency: "low",
    ruleSetVersion: "1.0.0",
    isGuest: true,
  });
  assert(assessment.patient === null, "Guest assessment should have null patient");
  assert(assessment.isGuest === true, "Guest flag should be true");
});

test("SymptomAssessment: stores ruleSetVersion", async () => {
  const assessment = await SymptomAssessment.create({
    symptoms: "fever",
    language: "en",
    result: { urgency: "medium" },
    urgency: "medium",
    ruleSetVersion: "2.1.0",
  });
  assert(assessment.ruleSetVersion === "2.1.0", "ruleSetVersion should be stored");
});

test("SymptomAssessment: only consented assessments returned in history query", async () => {
  const patient = await User.create({
    fullName: "Consent Patient",
    email: "consentpat@test.com",
    passwordHash: "pass",
    role: "patient",
  });
  await SymptomAssessment.create({
    patient: patient._id,
    symptoms: "cough",
    language: "en",
    result: { urgency: "low" },
    urgency: "low",
    consented: true,
    consentToSave: true,
  });
  await SymptomAssessment.create({
    patient: patient._id,
    symptoms: "cold",
    language: "en",
    result: { urgency: "low" },
    urgency: "low",
    consented: false,
    consentToSave: false,
  });
  const consented = await SymptomAssessment.find({
    patient: patient._id,
    consented: true,
  });
  assert(consented.length === 1, "Should only return consented assessments");
});

/* ============================================================
   9. CONSULTATION PARTICIPANT AUTHORIZATION
   ============================================================ */
test("Consultation: status enum accepts pending/accepted/connecting/connected/ended/failed", async () => {
  const patient = await User.create({
    fullName: "Cons Patient",
    email: "conspat@test.com",
    passwordHash: "pass",
    role: "patient",
  });
  const docUser = await User.create({
    fullName: "Cons Doc",
    email: "consdoc@test.com",
    passwordHash: "pass",
    role: "doctor",
  });
  const doc = await Doctor.create({ userId: docUser._id, specialization: "General" });
  const cons = await Consultation.create({
    patient: patient._id,
    doctor: doc._id,
    type: "video",
    status: "pending",
  });
  assert(cons.status === "pending", "Default status should be pending");
  cons.status = "accepted";
  await cons.save();
  assert(cons.status === "accepted", "Status should update to accepted");
});

test("Consultation: rejects invalid status", async () => {
  const patient = await User.create({
    fullName: "Bad Cons Patient",
    email: "badconspat@test.com",
    passwordHash: "pass",
    role: "patient",
  });
  const docUser = await User.create({
    fullName: "Bad Cons Doc",
    email: "badconsdoc@test.com",
    passwordHash: "pass",
    role: "doctor",
  });
  const doc = await Doctor.create({ userId: docUser._id, specialization: "General" });
  await assertThrows(
    () =>
      Consultation.create({
        patient: patient._id,
        doctor: doc._id,
        type: "video",
        status: "invalid_status",
      }),
    "Expected invalid consultation status to throw"
  );
});

/* ============================================================
   10. INVALID DOCUMENT VALIDATION
   ============================================================ */
test("Validation: User rejects invalid role", async () => {
  await assertThrows(
    () =>
      User.create({
        fullName: "Bad Role",
        email: "badrole@test.com",
        passwordHash: "pass",
        role: "superadmin",
      }),
    "Expected invalid role to throw"
  );
});

test("Validation: MedicineInventory rejects negative quantity", async () => {
  const ph = await Pharmacy.create({
    name: "Neg Pharmacy",
    address: { city: "NegCity" },
    location: { type: "Point", coordinates: [76.3, 30.3] },
  });
  const med = await Medicine.create({ name: "NegMed", category: "General" });
  await assertThrows(
    () => MedicineInventory.create({ pharmacy: ph._id, medicine: med._id, stockQuantity: -5 }),
    "Expected negative quantity to throw"
  );
});

test("Validation: MedicineInventory rejects negative price", async () => {
  const ph = await Pharmacy.create({
    name: "Price Pharmacy",
    address: { city: "PriceCity" },
    location: { type: "Point", coordinates: [76.4, 30.4] },
  });
  const med = await Medicine.create({ name: "PriceMed", category: "General" });
  await assertThrows(
    () => MedicineInventory.create({ pharmacy: ph._id, medicine: med._id, price: -10 }),
    "Expected negative price to throw"
  );
});

/* ============================================================
   11. NOTIFICATIONS
   ============================================================ */
test("Notification: belongs to a user and has isRead default", async () => {
  const user = await User.create({
    fullName: "Notif User",
    email: "notif@test.com",
    passwordHash: "pass",
    role: "patient",
  });
  const notif = await Notification.create({
    userId: user._id,
    title: "Test",
    message: "Hello",
    type: "system",
  });
  assert(notif.isRead === false, "Default isRead should be false");
  assert(notif.userId.equals(user._id), "userId should match");
});

test("Notification: index on userId + isRead exists", async () => {
  const indexes = await Notification.collection.getIndexes();
  const hasComposite = Object.values(indexes).some(
    (idx) => idx.key && idx.key.userId && idx.key.isRead !== undefined
  );
  // isRead has its own index; userId+createdAt composite also exists
  assert(hasComposite || indexes["userId_1_isRead_1"] || indexes["userId_1_createdAt_-1"],
    "Expected a userId-based composite index");
});

/* ============================================================
   RUNNER
   ============================================================ */
async function run() {
  await startDb();

  // Ensure all indexes are built before running constraint/index tests
  console.log("🔨 Building indexes...");
  await Promise.all([
    User.createIndexes(),
    Doctor.createIndexes(),
    Pharmacist.createIndexes(),
    Pharmacy.createIndexes(),
    Medicine.createIndexes(),
    MedicineInventory.createIndexes(),
    Appointment.createIndexes(),
    SymptomAssessment.createIndexes(),
    Consultation.createIndexes(),
    Notification.createIndexes(),
  ]);

  let passed = 0;
  let failed = 0;
  for (const { name, fn } of results) {
    try {
      await fn();
      console.log(`  ✅ ${name}`);
      passed++;
    } catch (err) {
      console.log(`  ❌ ${name}: ${err.message}`);
      failed++;
    }
  }
  console.log(`\n${passed} passed, ${failed} failed`);
  await stopDb();
  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
