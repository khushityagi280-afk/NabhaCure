import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { Loading } from "./components/StateUI";
import { useAuth } from "./context/AuthContext";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import PatientDashboard from "./pages/PatientDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import PharmacistDashboard from "./pages/PharmacistDashboard";
import SymptomChecker from "./pages/SymptomChecker";
import AIResult from "./pages/AIResult";
import AIFollowUp from "./pages/AIFollowUp";
import FindDoctors from "./pages/FindDoctors";
import DoctorProfile from "./pages/DoctorProfile";
import AppointmentBooking from "./pages/AppointmentBooking";
import AppointmentStatus from "./pages/AppointmentStatus";
import Receipt from "./pages/Receipt";
import TrackAppointment from "./pages/TrackAppointment";
import Consultation from "./pages/Consultation";
import MedicinesSearch from "./pages/MedicinesSearch";
import NearbyPharmacies from "./pages/NearbyPharmacies";
import ProfileSettings from "./pages/ProfileSettings";
import About from "./pages/About";
import Privacy from "./pages/Privacy";
import Contact from "./pages/Contact";
import Offline from "./pages/Offline";
import NotFound from "./pages/NotFound";

// Role-based dashboard routing (frontend only; backend enforces real auth)
function DashboardRouter() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "doctor") return <DoctorDashboard />;
  if (user.role === "pharmacist") return <PharmacistDashboard />;
  return <PatientDashboard />;
}

// Doctor and pharmacist dashboards open directly — no login screen. If nobody
// is signed in as that role, we silently sign in with the shared demo account.
function RoleEntry({ role, children }) {
  const { user, demoLogin } = useAuth();
  const [ready, setReady] = useState(user?.role === role);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.role === role) return; // already signed in as this role
    let active = true;
    demoLogin(role)
      .then(() => active && setReady(true))
      .catch((err) => active && setError(err.message || "Could not open the dashboard."));
    return () => {
      active = false;
    };
  }, [role, user?.role, demoLogin]);

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }
  if (!ready) {
    return <Loading />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route path="/symptom-checker" element={<SymptomChecker />} />
          <Route path="/ai-followup" element={<AIFollowUp />} />
          <Route path="/ai-result" element={<AIResult />} />

          <Route path="/doctors" element={<FindDoctors />} />
          <Route path="/doctors/:id" element={<DoctorProfile />} />

          <Route path="/medicines" element={<MedicinesSearch />} />
          <Route path="/pharmacies" element={<NearbyPharmacies />} />

          {/* Public: look up an appointment by its tracking ID */}
          <Route path="/track" element={<TrackAppointment />} />
          <Route path="/receipt/:trackingId" element={<Receipt />} />

          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/contact" element={<Contact />} />

          <Route path="/offline" element={<Offline />} />

          {/* Protected routes */}
          <Route
            path="/book-appointment/:id"
            element={
              <ProtectedRoute>
                <AppointmentBooking />
              </ProtectedRoute>
            }
          />
          <Route
            path="/appointments"
            element={
              <ProtectedRoute>
                <AppointmentStatus />
              </ProtectedRoute>
            }
          />
          <Route
            path="/consultation/:id"
            element={
              <ProtectedRoute>
                <Consultation />
              </ProtectedRoute>
            }
          />
          {/* Public: doctor & pharmacist dashboards open directly (no login) */}
          <Route
            path="/dashboard/doctor"
            element={
              <RoleEntry role="doctor">
                <DoctorDashboard />
              </RoleEntry>
            }
          />
          <Route
            path="/dashboard/pharmacist"
            element={
              <RoleEntry role="pharmacist">
                <PharmacistDashboard />
              </RoleEntry>
            }
          />

          <Route
            path="/dashboard/:role"
            element={
              <ProtectedRoute>
                <DashboardRouter />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardRouter />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfileSettings />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
