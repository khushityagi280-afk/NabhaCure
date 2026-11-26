/**
 * Smoke test for NabhaCure backend APIs.
 * Uses mongodb-memory-server for an in-memory MongoDB.
 * Run: node tests/smoke.test.js
 */
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { config } from "dotenv";

config();

let mongoServer;

async function startDb() {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URI = uri;
  await mongoose.connect(uri);
  console.log("✅ In-memory MongoDB started:", uri);
}

async function stopDb() {
  await mongoose.disconnect();
  await mongoServer.stop();
}

async function request(baseUrl, method, path, body, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  await startDb();

  process.env.PORT = "5099";
  const { default: app } = await import("../server.js");
  const baseUrl = `http://localhost:${process.env.PORT}`;

  const results = [];
  const test = (name, fn) => results.push({ name, fn });

  let patientToken, doctorToken, pharmacistToken;
  let doctorId, appointmentId, consultationId;

  test("GET /api/health", async () => {
    const r = await request(baseUrl, "GET", "/api/health");
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("POST /api/auth/signup (patient)", async () => {
    const r = await request(baseUrl, "POST", "/api/auth/signup", {
      fullName: "Test Patient",
      email: "patient@test.com",
      password: "password123",
      role: "patient",
    });
    if (r.status !== 201) throw new Error(`Expected 201, got ${r.status}: ${JSON.stringify(r.data)}`);
    patientToken = r.data.data.token;
  });

  test("POST /api/auth/signup (duplicate email → 409)", async () => {
    const r = await request(baseUrl, "POST", "/api/auth/signup", {
      fullName: "Dup",
      email: "patient@test.com",
      password: "password123",
    });
    if (r.status !== 409) throw new Error(`Expected 409, got ${r.status}`);
  });

  test("POST /api/auth/login", async () => {
    const r = await request(baseUrl, "POST", "/api/auth/login", {
      email: "patient@test.com",
      password: "password123",
    });
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}: ${JSON.stringify(r.data)}`);
    patientToken = r.data.data.token;
  });

  test("POST /api/auth/login (wrong password → 401)", async () => {
    const r = await request(baseUrl, "POST", "/api/auth/login", {
      email: "patient@test.com",
      password: "wrongpass",
    });
    if (r.status !== 401) throw new Error(`Expected 401, got ${r.status}`);
  });

  test("GET /api/auth/me", async () => {
    const r = await request(baseUrl, "GET", "/api/auth/me", null, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
    if (r.data.data.email !== "patient@test.com") throw new Error("Email mismatch");
  });

  test("GET /api/auth/me (no token → 401)", async () => {
    const r = await request(baseUrl, "GET", "/api/auth/me");
    if (r.status !== 401) throw new Error(`Expected 401, got ${r.status}`);
  });

  test("POST /api/auth/signup (doctor)", async () => {
    const r = await request(baseUrl, "POST", "/api/auth/signup", {
      fullName: "Dr. Test",
      email: "doctor@test.com",
      password: "password123",
      role: "doctor",
    });
    if (r.status !== 201) throw new Error(`Expected 201, got ${r.status}: ${JSON.stringify(r.data)}`);
    doctorToken = r.data.data.token;
    const { default: Doctor } = await import("../models/Doctor.js");
    const doc = await Doctor.findOne({ userId: r.data.data.user.id });
    doc.verificationStatus = "verified";
    doc.consultationTypes = ["in-person", "audio", "video"];
    await doc.save();
  });

  test("POST /api/auth/signup (pharmacist)", async () => {
    const r = await request(baseUrl, "POST", "/api/auth/signup", {
      fullName: "Pharmacist Test",
      email: "pharma@test.com",
      password: "password123",
      role: "pharmacist",
    });
    if (r.status !== 201) throw new Error(`Expected 201, got ${r.status}: ${JSON.stringify(r.data)}`);
    pharmacistToken = r.data.data.token;
    const { default: Pharmacist } = await import("../models/Pharmacist.js");
    const ph = await Pharmacist.findOne({ userId: r.data.data.user.id });
    ph.verificationStatus = "verified";
    await ph.save();
  });

  test("POST /api/symptoms/analyze (guest, low urgency)", async () => {
    const r = await request(baseUrl, "POST", "/api/symptoms/analyze", {
      symptoms: "mild headache and tiredness",
      language: "en",
    });
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
    if (!["low", "medium", "high"].includes(r.data.data.urgency)) throw new Error("Invalid urgency");
  });

  test("POST /api/symptoms/analyze (high urgency — chest pain)", async () => {
    const r = await request(baseUrl, "POST", "/api/symptoms/analyze", {
      symptoms: "severe chest pain and difficulty breathing",
      language: "en",
    });
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
    if (r.data.data.urgency !== "high") throw new Error(`Expected high urgency, got ${r.data.data.urgency}`);
  });

  test("POST /api/symptoms/analyze (follow-up questions, then refined + saved)", async () => {
    // Step 1 — a non-emergency returns clarifying questions instead of an answer.
    const first = await request(baseUrl, "POST", "/api/symptoms/analyze", {
      symptoms: "fever and cough",
      language: "en",
      consentToSave: true,
    }, patientToken);
    if (first.status !== 200) throw new Error(`Expected 200, got ${first.status}`);
    if (first.data.data.status !== "needs_more_info") {
      throw new Error(`Expected needs_more_info, got ${first.data.data.status}`);
    }
    const questions = first.data.data.questions;
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("Expected at least one follow-up question");
    }

    // Step 2 — answer the questions; the refined assessment is saved.
    const answers = questions.map((q) => ({ id: q.id, value: q.options[0].value }));
    const second = await request(baseUrl, "POST", "/api/symptoms/analyze", {
      symptoms: "fever and cough",
      language: "en",
      consentToSave: true,
      answers,
    }, patientToken);
    if (second.status !== 200) throw new Error(`Expected 200, got ${second.status}`);
    if (second.data.data.status !== "complete") throw new Error("Expected complete assessment");
    if (!second.data.data.saved) throw new Error("Expected assessment to be saved");
  });

  test("GET /api/symptoms/history", async () => {
    const r = await request(baseUrl, "GET", "/api/symptoms/history", null, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("GET /api/doctors", async () => {
    const r = await request(baseUrl, "GET", "/api/doctors");
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("GET /api/doctors/:id", async () => {
    const me = await request(baseUrl, "GET", "/api/doctors/me/profile", null, doctorToken);
    doctorId = me.data.data._id;
    const r = await request(baseUrl, "GET", `/api/doctors/${doctorId}`);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("GET /api/doctors/nearby (invalid coords → 400)", async () => {
    const r = await request(baseUrl, "GET", "/api/doctors/nearby?lat=999&lng=999");
    if (r.status !== 400) throw new Error(`Expected 400, got ${r.status}`);
  });

  test("PATCH /api/users/me", async () => {
    const r = await request(baseUrl, "PATCH", "/api/users/me", {
      preferredLanguage: "hi",
    }, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
    if (r.data.data.preferredLanguage !== "hi") throw new Error("Language not updated");
  });

  test("POST /api/appointments", async () => {
    await request(baseUrl, "PATCH", "/api/doctors/me/availability", {
      availabilitySchedule: [
        { date: "2099-01-01", slots: [{ time: "10:00", isBooked: false }] },
      ],
    }, doctorToken);

    const r = await request(baseUrl, "POST", "/api/appointments", {
      doctorId,
      date: "2099-01-01",
      slot: "10:00",
      consultationType: "video",
      reason: "Checkup",
    }, patientToken);
    if (r.status !== 201) throw new Error(`Expected 201, got ${r.status}: ${JSON.stringify(r.data)}`);
    appointmentId = r.data.data.id;
  });

  test("POST /api/appointments (double-booking → 409)", async () => {
    const r = await request(baseUrl, "POST", "/api/appointments", {
      doctorId,
      date: "2099-01-01",
      slot: "10:00",
      consultationType: "video",
    }, patientToken);
    if (r.status !== 409) throw new Error(`Expected 409, got ${r.status}`);
  });

  test("GET /api/appointments/my", async () => {
    const r = await request(baseUrl, "GET", "/api/appointments/my", null, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("PATCH /api/appointments/:id/reschedule", async () => {
    await request(baseUrl, "PATCH", "/api/doctors/me/availability", {
      availabilitySchedule: [
        { date: "2099-01-01", slots: [{ time: "10:00", isBooked: true }, { time: "11:00", isBooked: false }] },
      ],
    }, doctorToken);

    const r = await request(baseUrl, "PATCH", `/api/appointments/${appointmentId}/reschedule`, {
      date: "2099-01-01",
      slot: "11:00",
    }, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}: ${JSON.stringify(r.data)}`);
  });

  test("PATCH /api/appointments/:id/cancel", async () => {
    const r = await request(baseUrl, "PATCH", `/api/appointments/${appointmentId}/cancel`, null, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("POST /api/consultations/request", async () => {
    const r = await request(baseUrl, "POST", "/api/consultations/request", {
      doctorId,
      type: "video",
    }, patientToken);
    if (r.status !== 201) throw new Error(`Expected 201, got ${r.status}: ${JSON.stringify(r.data)}`);
    consultationId = r.data.data.id;
  });

  test("POST /api/consultations/:id/accept (doctor)", async () => {
    const r = await request(baseUrl, "POST", `/api/consultations/${consultationId}/accept`, null, doctorToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}: ${JSON.stringify(r.data)}`);
  });

  test("PATCH /api/consultations/:id/end", async () => {
    const r = await request(baseUrl, "PATCH", `/api/consultations/${consultationId}/end`, {
      notes: "Consultation complete",
    }, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}: ${JSON.stringify(r.data)}`);
  });

  test("GET /api/medicines", async () => {
    const r = await request(baseUrl, "GET", "/api/medicines");
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("GET /api/pharmacies", async () => {
    const r = await request(baseUrl, "GET", "/api/pharmacies");
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("GET /api/pharmacies/nearby (invalid → 400)", async () => {
    const r = await request(baseUrl, "GET", "/api/pharmacies/nearby?lat=abc&lng=xyz");
    if (r.status !== 400) throw new Error(`Expected 400, got ${r.status}`);
  });

  test("POST /api/inventory (pharmacist, medicine doesn't exist → 404)", async () => {
    const r = await request(baseUrl, "POST", "/api/inventory", {
      medicineId: new mongoose.Types.ObjectId().toString(),
      stockQuantity: 10,
      price: 50,
    }, pharmacistToken);
    if (r.status !== 404) throw new Error(`Expected 404, got ${r.status}`);
  });

  test("GET /api/inventory (patient → 403)", async () => {
    const r = await request(baseUrl, "GET", "/api/inventory", null, patientToken);
    if (r.status !== 403) throw new Error(`Expected 403, got ${r.status}`);
  });

  test("GET /api/users/me/notifications", async () => {
    const r = await request(baseUrl, "GET", "/api/users/me/notifications", null, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  test("DELETE /api/users/me", async () => {
    const r = await request(baseUrl, "DELETE", "/api/users/me", null, patientToken);
    if (r.status !== 200) throw new Error(`Expected 200, got ${r.status}`);
  });

  let passed = 0, failed = 0;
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
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
}).finally(async () => {
  await stopDb();
  process.exit(0);
});
