import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, getToken, setToken, clearSession } from "../services/api";

const AuthContext = createContext(null);

const USER_KEY = "nabhacure_user";

// Doctor and pharmacist dashboards open directly (no login screen) using these
// shared demo accounts. Real deployments must replace this with clinic-issued
// credentials and server-side authorization.
const DEMO_ACCOUNTS = {
  doctor: { email: "demo.doctor@nabhacure.dev", password: "Demo@12345" },
  pharmacist: { email: "demo.pharmacist@nabhacure.dev", password: "Demo@12345" },
};

/** Backend user -> the shape the UI uses (fullName -> name). */
function toUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.fullName || "",
    email: u.email || "",
    phone: u.phone || "",
    role: u.role || "patient",
    preferredLanguage: u.preferredLanguage || "en",
    isVerified: !!u.isVerified,
  };
}

function readStoredUser() {
  try {
    const saved = localStorage.getItem(USER_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

/** Normalise an Indian mobile number to +91XXXXXXXXXX so a 10-digit entry matches stored numbers. */
function normalizePhone(input) {
  const raw = String(input || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return digits ? `+${digits}` : raw;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  useEffect(() => {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  }, [user]);

  // Restore the session on load: if a token exists, confirm it with the API.
  useEffect(() => {
    if (!getToken()) return;
    let active = true;
    api
      .getMe()
      .then((me) => {
        if (active) setUser(toUser(me));
      })
      .catch(() => {
        if (active) {
          clearSession();
          setUser(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  /** `identifier` may be an email address or a phone number. */
  const login = useCallback(async ({ identifier, password }) => {
    const id = String(identifier || "").trim();
    const isEmail = id.includes("@");
    const data = await api.login({
      email: isEmail ? id.toLowerCase() : undefined,
      phone: isEmail ? undefined : normalizePhone(id),
      password,
    });
    setToken(data.token);
    const nextUser = toUser(data.user);
    setUser(nextUser);
    return nextUser;
  }, []);

  const signup = useCallback(async ({ name, identifier, password, role = "patient" }) => {
    const id = String(identifier || "").trim();
    const isEmail = id.includes("@");
    const data = await api.signup({
      fullName: String(name || "").trim(),
      email: isEmail ? id.toLowerCase() : undefined,
      phone: isEmail ? undefined : normalizePhone(id),
      password,
      role,
    });
    setToken(data.token);
    const nextUser = toUser(data.user);
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  /** Direct entry for the doctor / pharmacist dashboards — no login screen. */
  const demoLogin = useCallback(async (role) => {
    const account = DEMO_ACCOUNTS[role];
    if (!account) throw new Error(`No demo account for role: ${role}`);
    const data = await api.login({ email: account.email, password: account.password });
    setToken(data.token);
    const nextUser = toUser(data.user);
    setUser(nextUser);
    return nextUser;
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
    // Best-effort persist to the backend (name / phone / language).
    if (patch?.name !== undefined || patch?.phone !== undefined) {
      api
        .updateProfile({
          ...(patch.name !== undefined && { fullName: patch.name }),
          ...(patch.phone !== undefined && { phone: patch.phone }),
        })
        .catch(() => {});
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, signup, logout, updateUser, demoLogin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
