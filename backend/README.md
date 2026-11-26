# NabhaCure Backend API

Secure, maintainable backend for **NabhaCure** — an AI-assisted rural healthcare web application. Built with Node.js, Express.js, MongoDB (Mongoose), JWT authentication, and role-based authorization.

> ⚠️ This backend is ready for integration with the existing React frontend. The symptom checker uses a **transparent rule-based engine**, **not** a clinically validated AI model. Doctor/pharmacist accounts must be **verified by an admin** before they can provide professional services.

---

## 1. Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js ≥ 18 |
| Framework | Express.js 4 |
| Database | MongoDB (Atlas or local) via Mongoose 8 |
| Auth | JWT (jsonwebtoken) + bcryptjs hashing |
| Validation | express-validator |
| Security | Helmet, CORS, express-rate-limit |
| Logging | morgan (dev only) |

---

## 2. Project Structure

```
backend/
├── config/
│   ├── db.js            # MongoDB connection (MONGO_URI)
│   └── env.js           # Centralized env config + validation
├── controllers/         # Request handlers (business logic)
│   ├── auth.controller.js
│   ├── user.controller.js
│   ├── doctor.controller.js
│   ├── appointment.controller.js
│   ├── consultation.controller.js
│   ├── medicine.controller.js
│   ├── pharmacy.controller.js
│   ├── inventory.controller.js
│   └── symptom.controller.js
├── middleware/
│   ├── auth.js          # authenticate, authorizeRoles, optionalAuthenticate
│   ├── errorHandler.js  # Centralized error + 404 handler
│   ├── rateLimit.js     # apiLimiter, authLimiter
│   └── validate.js      # express-validator runner
├── models/              # Mongoose schemas
│   ├── User.js, Doctor.js, Pharmacist.js, Pharmacy.js
│   ├── Medicine.js, MedicineInventory.js
│   ├── Appointment.js, Consultation.js, SymptomAssessment.js
│   └── Notification.js
├── routes/              # Express routers
│   ├── auth.routes.js, user.routes.js, doctor.routes.js
│   ├── appointment.routes.js, consultation.routes.js
│   ├── medicine.routes.js, pharmacy.routes.js
│   ├── inventory.routes.js, symptom.routes.js
├── scripts/
│   └── seed.js          # Idempotent demo-data seeder (dev only)
├── services/            # Reusable business logic
│   ├── symptomService.js   # Rule-based symptom assessment
│   ├── tokenService.js     # JWT generate/verify
│   └── geoService.js       # Haversine distance + geospatial helpers
├── utils/
│   └── ApiResponse.js   # ApiResponse, ApiError, asyncHandler
├── validators/          # express-validator rule arrays
│   ├── auth.validators.js, user.validators.js
│   ├── appointment.validators.js, consultation.validators.js
│   ├── inventory.validators.js, symptom.validators.js
├── tests/
│   ├── smoke.test.js    # In-memory MongoDB end-to-end smoke tests
│   └── db.test.js       # Schema, index, and constraint unit tests
├── server.js            # Express app entry point
├── .env.example
└── package.json
```

---

## 3. Installation & Run

### Prerequisites
- Node.js ≥ 18
- A running MongoDB instance (local or Atlas)

### Steps

```bash
# 1. Install dependencies
cd backend
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — set MONGO_URI, JWT_SECRET, CLIENT_ORIGIN, etc.

# 3. Start the server
npm start          # production
npm run dev        # development (auto-reload)

# 4. Run smoke tests (uses in-memory MongoDB, no external DB needed)
npm test
```

The server listens on `PORT` (default `5000`). Health check: `GET http://localhost:5000/api/health`.

---

## 4. Database Setup

NabhaCure uses **MongoDB** with **Mongoose** ODM. Database name: `nabhacure`.

### 4.1 Choose a MongoDB instance

**Option A — Local MongoDB (development):

```bash
# Install MongoDB Community Edition, then start it:
mongod --dbpath /path/to/data

# Connection string:
mongodb://localhost:27017/nabhacure
```

**Option B — MongoDB Atlas (cloud):**

1. Create a free cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Create a database user and whitelist your IP.
3. Copy the connection string and set `MONGO_URI` in `.env`:
   ```
   mongodb+srv://<user>:<password>@cluster0.mongodb.net/nabhacure?retryWrites=true&w=majority
   ```

### 4.2 Connection configuration

The connection is managed by `config/db.js`:

- Reads `MONGO_URI` from environment variables.
- Connects via Mongoose with a 10-second server selection timeout.
- Logs the host and database name on success (never logs passwords).
- Exits the process with code 1 if the connection fails in production.

```bash
# Verify the connection works
npm start
# ✅ MongoDB connected: localhost/nabhacure
```

### 4.3 Collections & Models

| Collection | Model | Key fields |
|-----------|-------|------------|
| `users` | `User` | `fullName`, `email`/`phone` (unique), `passwordHash`, `role`, `preferredLanguage`, `accountStatus`, `isVerified` |
| `doctors` | `Doctor` | `userId` (unique), `specialization`, `verificationStatus`, `location` (2dsphere), `consultationTypes`, `availabilitySchedule` |
| `pharmacists` | `Pharmacist` | `userId` (unique), `pharmacy`, `verificationStatus` |
| `pharmacies` | `Pharmacy` | `name`, `address`, `location` (2dsphere), `verificationStatus` |
| `medicines` | `Medicine` | `name`, `genericName`, `brandName`, `category`, `informationalSource` |
| `medicineinventories` | `MedicineInventory` | `pharmacy` + `medicine` (unique), `stockQuantity`, `stockStatus`, `price`, `lastUpdatedAt` |
| `appointments` | `Appointment` | `patient`, `doctor`, `date`, `slot` (unique composite), `status`, `bookingReference` |
| `symptomassessments` | `SymptomAssessment` | `patient` (nullable), `symptoms`, `urgency`, `ruleSetVersion`, `consentToSave`, `isGuest` |
| `consultations` | `Consultation` | `patient`, `doctor`, `appointment`, `type`, `status` |
| `notifications` | `Notification` | `userId`, `type`, `title`, `message`, `isRead` |

### 4.4 Key Indexes

- **Users**: unique partial unique indexes on `email` and `phone` (sparse — only when present).
- **Doctors/Pharmacies**: `2dsphere` geospatial index on `location` for nearby search.
- **Appointments**: unique composite `(doctor, date, slot)` to prevent double-booking; composite indexes on `(doctor, date, status)` and `(patient, date, status)`.
- **MedicineInventory**: unique composite `(pharmacy, medicine)` to prevent duplicate stock records.
- **Medicines**: text index on `(name, genericName, brandName, category)` for case-insensitive search.
- **SymptomAssessments**: `(patient, createdAt)` for history queries.
- **Consultations**: `(patient, doctor, createdAt)`, `(patient, status)`, `(doctor, status)`.
- **Notifications**: `(userId, createdAt)`.

### 4.5 Seeding Demo Data (Development Only)

```bash
npm run seed
```

The seed script (`scripts/seed.js`):

- **Never runs in production** (guarded by `NODE_ENV !== "production"`).
- Inserts clearly-labeled demo records marked with `isDemo: true`.
- Is **idempotent** — clears all `isDemo` records before re-inserting.
- Demo doctors are **unverified** (not real professionals).
- Demo inventory stock is **unverified** (not live/confirmed stock).
- Demo appointments are **cancelled** (not active bookings).

Demo login credentials (all use password `Demo@12345`):

| Role | Email |
|------|-------|
| Patient | `demo.patient@nabhacure.dev` |
| Patient | `demo.patient2@nabhacure.dev` |
| Doctor | `demo.doctor@nabhacure.dev` |
| Pharmacist | `demo.pharmacist@nabhacure.dev` |
| Admin | `demo.admin@nabhacure.dev` |

---

## 5. Environment Variables

See [`.env.example`](.env.example) for the full list.

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No (default 5000) | Server port |
| `NODE_ENV` | No | `development` \| `production` |
| `MONGO_URI` | **Yes** | MongoDB connection string |
| `JWT_SECRET` | **Yes** (prod) | Secret for signing JWTs |
| `JWT_EXPIRES_IN` | No (default `7d`) | Token expiry |
| `CLIENT_ORIGIN` | No | Frontend URL for CORS |
| `RATE_LIMIT_WINDOW_MS` | No | Rate limit window |
| `RATE_LIMIT_MAX` | No | Max requests per window |
| `CALL_PROVIDER` | No | `webrtc` (default) \| `twilio` \| `agora` |
| `WEBRTC_SIGNALING_URL` | No | WebSocket URL for WebRTC signaling |
| `TWILIO_*` / `AGORA_*` | No | Provider credentials (optional) |

The server validates required variables at startup and warns if `JWT_SECRET` is the default dev value in production.

---

## 6. Authentication

- **JWT-based**, stateless. Tokens are returned on signup/login and must be sent as `Authorization: Bearer <token>`.
- **Logout** is client-side (discard the token). Stateless JWTs cannot be truly revoked server-side without a blacklist; the `/api/auth/logout` endpoint returns success and instructs the client to discard the token.
- **Roles**: `patient`, `doctor`, `pharmacist`, `admin`. Admin self-signup is blocked (defaults to `patient`).
- **Verification**: Doctors and pharmacists must be verified (`isVerified: true`) before they can offer consultations or manage inventory. Set this via an admin process (or directly in the DB for now).

---

## 7. API Reference

All responses use a consistent envelope:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "...",
  "data": { ... }
}
```

Errors return `success: false` with a `message` and optional `errors[]`.

### 6.1 Auth

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | No | Register a new user |
| POST | `/api/auth/login` | No | Login (email or mobile + password) |
| GET | `/api/auth/me` | Yes | Current user profile |
| POST | `/api/auth/logout` | Yes | Logout (client-side token discard) |

**Signup example:**
```json
POST /api/auth/signup
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "password123",
  "role": "patient",
  "preferredLanguage": "en"
}
```

**Login example:**
```json
POST /api/auth/login
{ "email": "jane@example.com", "password": "password123" }
```

### 6.2 Users (Profile & History)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/users/me` | Yes | Get profile |
| PATCH | `/api/users/me` | Yes | Update profile |
| GET | `/api/users/me/symptom-history` | Yes | Paginated saved symptom history |
| DELETE | `/api/users/me` | Yes | Delete account + personal data |

### 6.3 Symptom Assessment

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/symptoms/analyze` | Optional | Analyze symptoms (guest OK; saves history if authenticated + consent) |
| GET | `/api/symptoms/history` | Yes (patient) | Saved history |
| DELETE | `/api/symptoms/history/:id` | Yes (patient) | Delete a saved assessment |

**Example:**
```json
POST /api/symptoms/analyze
{
  "symptoms": "fever and cough for 2 days",
  "language": "en",
  "consentToSave": true
}
```

**Response excerpt:**
```json
{
  "urgency": "medium",
  "urgencyLabel": "medium",
  "isEmergency": false,
  "guidance": "Consult a doctor at the earliest...",
  "nextSteps": "Book an appointment with a general physician...",
  "recommendation": "Consult a qualified healthcare professional...",
  "disclaimer": "This is general health guidance and not a medical diagnosis...",
  "saved": true
}
```

### 6.4 Doctors

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/doctors` | No | List/search doctors (filters: `search`, `specialization`, `consultType`, `city`, `pincode`, `verified`) |
| GET | `/api/doctors/nearby` | No | Nearby doctors (`lat`, `lng`, `maxDistance` km, `specialization`) |
| GET | `/api/doctors/:id` | No | Doctor profile |
| GET | `/api/doctors/:id/availability` | No | Available slots & consult types |
| GET | `/api/doctors/me/profile` | Doctor | Own profile |
| GET | `/api/doctors/me/appointments` | Doctor | Assigned appointments |
| PATCH | `/api/doctors/me/appointments/:id/status` | Doctor | Update appointment status |
| PATCH | `/api/doctors/me/availability` | Doctor | Update available slots |

### 6.5 Appointments

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/appointments` | Yes | Book an appointment |
| GET | `/api/appointments/my` | Yes | Current user's appointments |
| GET | `/api/appointments/:id` | Yes | Single appointment (owner only) |
| PATCH | `/api/appointments/:id/cancel` | Yes (owner) | Cancel |
| PATCH | `/api/appointments/:id/reschedule` | Yes (owner) | Reschedule |

**Book example:**
```json
POST /api/appointments
{
  "doctorId": "65f...",
  "date": "2025-01-15",
  "slot": "10:00",
  "consultationType": "video",
  "reason": "Fever check"
}
```

> **Double-booking prevention:** A unique index on `(doctor, date, slot)` at the database level guarantees no two appointments share the same doctor+date+slot. The slot is also marked `isBooked` in the doctor's availability.

### 6.6 Consultations (Audio/Video)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/consultations/request` | Yes (patient) | Request a consultation |
| POST | `/api/consultations/:id/accept` | Yes (doctor) | Accept & start connecting |
| GET | `/api/consultations/:id` | Yes (participant) | Consultation details |
| PATCH | `/api/consultations/:id/end` | Yes (participant) | End the consultation |

**Request example:**
```json
POST /api/consultations/request
{
  "doctorId": "65f...",
  "appointmentId": "65f...",
  "type": "video"
}
```

**Response excerpt:**
```json
{
  "id": "65f...",
  "sessionId": "nc-a1b2c3...",
  "type": "video",
  "status": "pending",
  "provider": "webrtc",
  "signalingUrl": "ws://localhost:8080",
  "callConfigured": true,
  "note": "Use the sessionId to connect via the signaling server."
}
```

> **WebRTC preparation:** The backend generates a secure `sessionId` and returns the configured `signalingUrl`. The frontend uses these to establish a peer-to-peer connection via your signaling server. Provider secrets are never exposed to the client. If no calling service is configured, `callConfigured` is `false` and a clear note is returned.

### 6.7 Medicines

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/medicines` | No | Search medicines (`search`, `category`, pagination) |
| GET | `/api/medicines/categories` | No | Distinct categories |
| GET | `/api/medicines/:id` | No | Medicine details + disclaimer |

### 6.8 Pharmacies

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/pharmacies` | No | List pharmacies (`search`, `city`, `verified`) |
| GET | `/api/pharmacies/nearby` | No | Nearby pharmacies (`lat`, `lng`, `maxDistance` km) |
| GET | `/api/pharmacies/:id/inventory` | No | Pharmacy inventory with stock-freshness labels |
| GET | `/api/pharmacies/me/profile` | Pharmacist | Own pharmacy profile |

> **Stock freshness:** Inventory records older than 30 days (or with no `lastUpdated`) are labeled `unverified` rather than claiming the medicine is in stock.

### 6.9 Inventory (Pharmacist only)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/inventory` | Pharmacist | List own pharmacy inventory |
| POST | `/api/inventory` | Pharmacist | Add/update medicine stock (upsert) |
| PATCH | `/api/inventory/:id` | Pharmacist | Update stock/price |
| DELETE | `/api/inventory/:id` | Pharmacist | Remove inventory item |

---

## 8. Security

- **Passwords**: bcryptjs (salt rounds = 10), never stored in plain text, `passwordHash` excluded from queries and JSON output.
- **JWT**: Signed with `JWT_SECRET`, configurable expiry. Invalid/expired tokens rejected.
- **Authorization**: `authorizeRoles(...roles)` middleware on protected routes. Patients can only access their own appointments/consultations; doctors only their assigned ones; pharmacists only their own pharmacy inventory.
- **Input validation**: express-validator on all mutating endpoints; centralized `validate` middleware.
- **Rate limiting**: `apiLimiter` on all `/api` routes; stricter `authLimiter` (20 req / 15 min) on auth endpoints.
- **Helmet**: Security headers enabled.
- **CORS**: Restricted to `CLIENT_ORIGIN`.
- **Error handling**: Centralized middleware converts Mongoose/JWT errors to safe messages. Stack traces are only returned in development.
- **No hardcoded secrets**: All config via environment variables.

---

## 9. Frontend Integration

1. Set the backend URL in your frontend env (e.g., `VITE_API_URL=http://localhost:5000/api`).
2. On signup/login, store the JWT (e.g., in `localStorage` or a secure cookie).
3. Send `Authorization: Bearer <token>` on protected requests.
4. All list endpoints support `page` and `limit` query params for pagination.
5. The symptom, doctor, medicine, and pharmacy search endpoints are **public** (guest-accessible). Protected endpoints (appointments, consultations, inventory, history) return `401` without a valid token.
6. CORS is configured for `CLIENT_ORIGIN` — ensure it matches your frontend dev server (default `http://localhost:5173`).

---

## 10. Testing

### Smoke Tests (end-to-end API)

```bash
npm test
```

Runs `tests/smoke.test.js` against an in-memory MongoDB instance (via `mongodb-memory-server`). Covers:

- Database connection
- Signup, login, duplicate-account rejection, wrong-password rejection
- Unauthorized / wrong-role access (401 / 403)
- Guest access to public endpoints (symptoms, doctors, medicines, pharmacies)
- Symptom assessment validation & urgency levels (low/medium/high)
- Doctor search & invalid coordinate rejection
- Appointment creation, double-booking prevention (409), reschedule, cancel
- Consultation request → accept → end flow
- Medicine & pharmacy search
- Inventory authorization (patient → 403)
- Account deletion

### Database Layer Tests (schemas, indexes, constraints)

```bash
npm run test:db
```

Runs `tests/db.test.js` against an in-memory MongoDB. Covers:

- Database connection, disconnection, and recovery
- User registration & uniqueness constraints (email, phone)
- Password hash storage (bcrypt)
- Doctor & pharmacy references (one-to-one, one-to-many)
- 2dsphere geospatial indexes & nearby search
- Medicine inventory uniqueness (pharmacy + medicine)
- `stockStatus` auto-derivation & "Availability Not Verified" for stale stock
- Appointment double-booking protection
- Patient/doctor data access restrictions
- Consent-based symptom history (guest vs authenticated)
- Consultation status enum & participant authorization
- Invalid document validation (role, quantity, price)
- Notification ownership

---

## 11. External Services & Verified Data Still Required

The following are **not** bundled and must be configured/provided before production use:

| Item | Status | Notes |
|------|--------|-------|
| **MongoDB** | Required | Set `MONGO_URI` (Atlas or local). |
| **JWT_SECRET** | Required (prod) | Strong random secret. |
| **Real doctor/pharmacist verification** | Required | An admin/verification workflow to set `isVerified`. Currently set manually in DB. |
| **OTP / email / SMS verification** | Optional | No fake OTP. Integrate Twilio Verify / SMTP if needed (env placeholders provided). |
| **WebRTC signaling server** | Required for calls | Set `WEBRTC_SIGNALING_URL`. Or configure Twilio/Agora credentials. |
| **STUN/TURN servers** | Required for WebRTC | Configure in your signaling/WebRTC client. |
| **Geocoding provider** | Optional | For city/PIN → coordinate conversion (env placeholder provided). |
| **Genuine medicine & pharmacy data** | Required | Seed with authorized records. No prices/locations are invented. |
| **Medical review of symptom rules** | Required | `services/symptomService.js` rules must be reviewed by qualified professionals. |
| **HTTPS / reverse proxy** | Required (prod) | Terminate TLS at Nginx/Cloudflare/etc. |

---

## 12. Database-Related Tasks Still Requiring Backend API Integration

The database layer (models, schemas, indexes, seed, tests) is complete. The following API-level tasks remain to fully integrate the database into the application:

| # | Task | Description |
|---|------|-------------|
| 1 | **Appointment overlap prevention** | Currently uses exact-slot unique index `(doctor, date, slot)`. Add backend logic to detect overlapping `startTime`/`endTime` ranges for the same doctor on the same date (not just exact slot matches). Consider transactions or atomic `findOneAndUpdate` with overlap conditions. |
| 2 | **Symptom rule-set versioning in API** | The `ruleSetVersion` field is stored on assessments; ensure the symptom endpoint reads `SYMPTOM_RULE_SET_VERSION` from env and returns it in the response. |
| 3 | **Inventory `stockStatus` exposure** | Expose `stockStatus` and `availabilityLabel` in the pharmacy inventory API response so the frontend can show "Availability Not Verified" for stale stock. |
| 4 | **Doctor/pharmacist verification workflow** | Add admin endpoints to set `verificationStatus` (`pending` → `verified`/`rejected`). Currently requires manual DB updates. |
| 5 | **Appointment `startTime`/`endTime` population** | The booking endpoint should derive `startTime`/`endTime` from the slot (e.g., `10:00` → `startTime: "10:00"`, `endTime: "10:30"`) for overlap logic. |
| 6 | **Consultation status lifecycle** | Wire the `pending` → `accepted` → `connecting` → `connected` → `ended` flow to the real WebRTC/Twilio/Agora signaling implementation. Currently status changes are manual. |
| 7 | **Notification delivery** | Notifications are stored in the DB; add a real-time push mechanism (WebSocket / SNS / FCM) or a polling endpoint for the frontend. |
| 8 | **Guest symptom privacy cleanup** | Implement a scheduled job (cron) to delete guest symptom assessments (`isGuest: true`) older than X days to avoid retaining identifiable health data unnecessarily. |
| 9 | **Database migrations** | Add a migration framework (e.g., `migrate-mongo`) for schema changes between releases. |
| 10 | **MongoDB Atlas production config** | Set up Atlas connection pooling, TLS, and IP whitelisting for production. Update `MONGO_URI` with the Atlas connection string. |

---

## 13. Important Disclaimers

- The symptom assessment is a **rule-based heuristic**, not a clinically validated AI model. It includes a medical disclaimer and emergency guidance.
- No medicine prices, pharmacy locations, doctor profiles, or availability are invented. Only genuine configured records are returned.
- Consultation session creation does **not** mean a call is connected — the frontend receives real connection status from the WebRTC/provider implementation.
- Inventory stock is labeled `unverified` when stale; never claimed as in-stock.

---

## 14. License

Internal project — NabhaCure.
