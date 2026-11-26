// API service — talks to the NabhaCure backend (/api/*).
//
// The backend returns its own field names (fullName, consultationTypes, ...),
// so every response is run through a small adapter here. This keeps the rest of
// the app working with the same shapes it always used, and means components
// never have to know about backend naming.
//
// The base URL defaults to "/api" (Vite dev-proxies it to the Express server).
// Override with VITE_API_URL when the API lives on another origin.

const API_BASE = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

const TOKEN_KEY = "nabhacure_token";
const USER_KEY = "nabhacure_user";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * Thin fetch wrapper. Returns the `data` field of the API envelope and throws
 * an Error (with `.status`) on any non-2xx response.
 */
async function request(path, { method = "GET", body, auth = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      // Always hit the network so pharmacist/doctor updates show up immediately.
      cache: "no-store",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server. Please check that the backend is running.");
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const err = new Error(payload?.message || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return payload?.data ?? null;
}

/* ------------------------------------------------------------------ *
 * Adapters: backend shape -> the shape the UI already expects
 * ------------------------------------------------------------------ */

const toConsultType = (t) => (t === "in-person" ? "in-clinic" : t);
const fromConsultType = (t) => (t === "in-clinic" ? "in-person" : t);

function toDoctor(d) {
  if (!d) return null;
  return {
    id: d.id,
    name: d.fullName || "Doctor",
    specialization: d.specialization || "",
    clinic: d.clinicName || "",
    city: d.address?.city || "",
    pin: d.address?.pincode || "",
    experience: d.experienceYears ?? 0,
    languages: d.languages?.length ? d.languages : ["English"],
    consultTypes: (d.consultationTypes || []).map(toConsultType),
    fee: d.consultationFee ?? 0,
    rating: d.rating ?? 0,
    about: d.profileDescription || "",
    education: (d.qualifications || []).join(", "),
    distance: null,
    isVerified: !!d.isVerified,
  };
}

function toAppointment(a) {
  if (!a) return null;
  return {
    id: a.id,
    trackingId: a.trackingId || null,
    doctorId: a.doctorId,
    doctorName: a.doctorName || "Doctor",
    specialization: a.specialization || "",
    clinic: a.clinic || "",
    city: a.city || "",
    date: a.date,
    slot: a.slot,
    consultType: toConsultType(a.consultationType),
    status: a.status,
    patientName: a.patientName || "",
    patientPhone: a.patientPhone || "",
    patientAge: a.patientAge ?? null,
    amount: a.amount ?? 0,
    paymentStatus: a.paymentStatus || "pending",
    paymentId: a.paymentId || null,
    reason: a.reason || "",
    createdAt: a.createdAt,
  };
}

/** "08:00" -> minutes since midnight */
function toMinutes(value) {
  const [h, m] = String(value || "").split(":");
  const hours = Number(h);
  if (Number.isNaN(hours)) return null;
  return hours * 60 + (Number(m) || 0);
}

function openStatus(hours) {
  const open = toMinutes(hours?.open);
  const close = toMinutes(hours?.close);
  if (open === null || close === null) return "Hours unavailable";
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const isOpen = close >= open ? cur >= open && cur <= close : cur >= open || cur <= close;
  return isOpen ? "Open now" : "Closed";
}

// Deterministic "approximate" distance from a PIN, used only in demo mode.
function hash(str) {
  let h = 0;
  for (let i = 0; i < String(str).length; i++) h = (h << 5) - h + String(str).charCodeAt(i);
  return Math.abs(h);
}

function approxDistance(pin, targetPin) {
  if (!once(pin) || !once(targetPin)) return null;
  if (pin === targetPin) return 1;
  return (Math.abs(hash(targetPin) - hash(pin)) % 40) + 1;
}

function once(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

/** Flattened stock across every pharmacy (public endpoint). */
async function fetchAvailability() {
  const data = await request("/inventory/availability", { auth: false });
  return data?.items || [];
}

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

export const api = {
  /* ---------------- Auth ---------------- */
  login: ({ email, phone, password }) =>
    request("/auth/login", { method: "POST", body: { email, phone, password }, auth: false }),

  signup: ({ fullName, email, phone, password, role }) =>
    request("/auth/signup", {
      method: "POST",
      body: { fullName, email, phone, password, role },
      auth: false,
    }),

  getMe: () => request("/auth/me"),

  updateProfile: (patch) => request("/users/me", { method: "PATCH", body: patch }),

  /* ---------------- Doctors ---------------- */
  getDoctors: async ({ query, specialization, pin } = {}) => {
    const params = new URLSearchParams();
    if (query) params.set("search", query);
    if (specialization && specialization !== "All") params.set("specialization", specialization);
    params.set("limit", "100");

    const data = await request(`/doctors?${params.toString()}`, { auth: false });
    let list = (data?.items || []).map(toDoctor);
    if (once(pin)) {
      const userPin = String(pin).trim();
      list = list.map((d) => ({ ...d, distance: approxDistance(userPin, d.pin) }));
    }
    return list;
  },

  getDoctor: async (id) => {
    try {
      return toDoctor(await request(`/doctors/${id}`, { auth: false }));
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },

  getSpecializations: async () => {
    const data = await request("/doctors?limit=100", { auth: false });
    const set = new Set((data?.items || []).map((d) => d.specialization).filter(Boolean));
    return [...set].sort();
  },

  /* ---------------- Medicines ---------------- */
  getMedicines: async ({ query, category } = {}) => {
    const params = new URLSearchParams();
    if (query) params.set("search", query);
    if (category && category !== "All") params.set("category", category);
    params.set("limit", "100");

    const [data, availability] = await Promise.all([
      request(`/medicines?${params.toString()}`, { auth: false }),
      fetchAvailability(),
    ]);

    const stock = new Map();
    availability.forEach((row) => {
      const cur = stock.get(row.medicineId) || { qty: 0, minPrice: null };
      cur.qty += Number(row.stockQuantity) || 0;
      const price = Number(row.price);
      if (!Number.isNaN(price) && (cur.minPrice === null || price < cur.minPrice)) cur.minPrice = price;
      stock.set(row.medicineId, cur);
    });

    return (data?.items || []).map((m) => {
      const s = stock.get(m._id) || { qty: 0, minPrice: null };
      const sideEffects = Array.isArray(m.sideEffects) ? m.sideEffects.filter(Boolean) : [];
      return {
        id: m._id,
        name: m.name,
        category: m.category || "General",
        usage: m.usage || m.description || "—",
        dosage: m.dosage || "As directed",
        sideEffects: sideEffects.length ? sideEffects.join(", ") : "—",
        qty: s.qty,
        price: s.minPrice !== null ? `₹${s.minPrice}` : "—",
        inStock: s.qty > 0,
      };
    });
  },

  getMedicineCategories: async () => {
    const data = await request("/medicines/categories", { auth: false });
    return data?.categories || [];
  },

  // Pharmacists can add a brand-new medicine to the catalogue.
  createMedicine: (medicine) =>
    request("/medicines", {
      method: "POST",
      body: {
        name: medicine.name,
        category: medicine.category,
        usage: medicine.usage,
        dosage: medicine.dosage,
        sideEffects: medicine.sideEffects,
        description: medicine.description,
        dosageForm: medicine.dosageForm,
        requiresPrescription: medicine.requiresPrescription,
      },
    }),

  // Pharmacists can edit an existing medicine (name, category, details).
  // The change is picked up everywhere the catalogue is shown.
  updateMedicine: (id, patch) =>
    request(`/medicines/${id}`, {
      method: "PATCH",
      body: {
        name: patch.name,
        category: patch.category,
        usage: patch.usage,
        dosage: patch.dosage,
        sideEffects: patch.sideEffects,
        description: patch.description,
        dosageForm: patch.dosageForm,
        requiresPrescription: patch.requiresPrescription,
      },
    }),

  // Stores that carry a given medicine (with distance for the given PIN).
  getMedicineAvailability: async (medicineId, { pin } = {}) => {
    const [availability, pharmacies] = await Promise.all([
      fetchAvailability(),
      api.getPharmacies({ pin }),
    ]);
    const pharmacyIds = new Set(
      availability.filter((a) => a.medicineId === medicineId).map((a) => a.pharmacyId)
    );
    return pharmacies.filter((p) => pharmacyIds.has(p.id));
  },

  /* ---------------- Pharmacies ---------------- */
  getPharmacies: async ({ pin } = {}) => {
    const [data, availability] = await Promise.all([
      request("/pharmacies?limit=100", { auth: false }),
      fetchAvailability(),
    ]);

    const medsByPharmacy = new Map();
    availability.forEach((row) => {
      const list = medsByPharmacy.get(row.pharmacyId) || [];
      list.push(row.medicineId);
      medsByPharmacy.set(row.pharmacyId, list);
    });

    const userPin = once(pin) ? String(pin).trim() : "";

    return (data?.items || []).map((p) => {
      const addr = p.address || {};
      const street = addr.street || "";
      const city = addr.city || "";
      const pharmacyPin = addr.pincode || "";
      return {
        id: p._id,
        name: p.name,
        address: [street, city].filter(Boolean).join(", ") || city || street || "—",
        city,
        pin: pharmacyPin,
        hours: openStatus(p.operatingHours),
        phone: p.phone || "—",
        stockStatus: p.verificationStatus === "verified" ? "Verified" : "Unverified",
        medicineIds: medsByPharmacy.get(p._id) || [],
        distance: userPin ? approxDistance(userPin, pharmacyPin) : null,
      };
    });
  },

  /* ---------------- Payments (Razorpay) ---------------- */
  // Tells the client whether to open the Razorpay checkout ("live") or run the
  // built-in mock payment simulation ("mock" — no keys configured).
  getPaymentConfig: () => request("/payments/config", { auth: false }),

  createPaymentOrder: ({ appointmentId, trackingId }) =>
    request("/payments/order", { method: "POST", body: { appointmentId, trackingId } }),

  verifyPayment: async ({ appointmentId, trackingId, orderId, paymentId, signature }) =>
    toAppointment(
      await request("/payments/verify", {
        method: "POST",
        body: { appointmentId, trackingId, orderId, paymentId, signature },
      })
    ),

  /* ---------------- Symptom checker (AI / LLM) ---------------- */
  // Runs symptom text through the backend AI service. When no AI_API_KEY is
  // configured the backend replies in "mock" mode using its rule engine, so this
  // works without any external credentials. `mode` is "mock" | "live" | "fallback".
  //
  // Two-step flow: the first call returns `status: "needs_more_info"` with a few
  // clarifying `questions`; call again with `answers` for the final assessment.
  analyzeSymptoms: ({ symptoms, language = "en", answers, consentToSave = false } = {}) =>
    request("/symptoms/analyze", {
      method: "POST",
      body: { symptoms, language, answers, consentToSave },
    }),

  /* ---------------- Pharmacist inventory ---------------- */
  // The signed-in pharmacist's own pharmacy (for "available at" display).
  getMyPharmacy: async () => {
    const data = await request("/pharmacies/me/profile");
    const p = data?.pharmacy || null;
    if (!p) return null;
    const addr = p.address || {};
    return {
      id: p._id,
      name: p.name || "",
      address: [addr.street, addr.city].filter(Boolean).join(", ") || addr.city || "",
      city: addr.city || "",
      pin: addr.pincode || "",
      phone: p.phone || "",
      isVerified: p.verificationStatus === "verified",
    };
  },

  getInventory: async () => {
    const data = await request("/inventory");
    return (data?.items || []).map((i) => ({
      id: i._id,
      medicineId: i.medicine?._id || i.medicine,
      name: i.medicine?.name || "Medicine",
      category: i.medicine?.category || "",
      qty: i.stockQuantity ?? 0,
      price: i.price ?? 0,
    }));
  },

  addInventoryItem: ({ medicineId, qty, price }) =>
    request("/inventory", {
      method: "POST",
      body: { medicineId, stockQuantity: Number(qty) || 0, price: Number(price) || 0 },
    }),

  updateInventoryItem: (id, { qty, price }) =>
    request(`/inventory/${id}`, {
      method: "PATCH",
      body: { stockQuantity: Number(qty) || 0, price: Number(price) || 0 },
    }),

  deleteInventoryItem: (id) => request(`/inventory/${id}`, { method: "DELETE" }),

  /* ---------------- Appointments ---------------- */
  // Doctor's shared panel: opts.all=true returns every doctor's requests, so a
  // patient booking with any doctor still shows up on the dashboard.
  getAppointments: async (opts = {}) => {
    const data = await request(`/appointments/my${opts.all ? "?scope=all" : ""}`);
    return (data?.items || []).map(toAppointment);
  },

  createAppointment: async (appt) => {
    const created = await request("/appointments", {
      method: "POST",
      body: {
        doctorId: appt.doctorId,
        date: appt.date,
        slot: appt.slot,
        consultationType: fromConsultType(appt.consultType),
        patientName: appt.patientName,
        patientPhone: appt.patientPhone,
        patientAge: appt.patientAge,
        amount: appt.amount,
        reason: appt.reason || "",
      },
    });
    return toAppointment(created);
  },

  getAppointmentByTracking: async (trackingId) => {
    const ref = String(trackingId || "").trim();
    if (!ref) return null;
    try {
      return toAppointment(await request(`/appointments/track/${encodeURIComponent(ref)}`, { auth: false }));
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },

  // Doctor accepts ("confirmed") or rejects ("cancelled") a request.
  updateAppointmentStatus: async (id, status) => {
    await request(`/doctors/me/appointments/${id}/status`, { method: "PATCH", body: { status } });
    return true;
  },

  cancelAppointment: async (id) => {
    await request(`/appointments/${id}/cancel`, { method: "PATCH" });
    return true;
  },
};

export default api;
