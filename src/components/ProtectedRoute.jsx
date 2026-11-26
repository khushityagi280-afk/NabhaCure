import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Frontend-only route guard. Real authorization must be enforced by the backend.
export default function ProtectedRoute({ children, role }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (role && user.role !== role) {
    return <Navigate to={`/dashboard/${user.role}`} replace />;
  }

  return children;
}
