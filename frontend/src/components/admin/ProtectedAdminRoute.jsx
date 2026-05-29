import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { authService } from "../../services/authService";

/**
 * ProtectedAdminRoute
 *
 * On every mount (page load / navigation to an admin route):
 * 1. Check for a local token first — if absent, redirect immediately.
 * 2. Verify the token server-side via GET /admin/me.
 *    - Valid   → render child routes
 *    - Invalid → clear local storage and redirect to login
 *
 * The loading state prevents a flash of admin content before the check completes.
 */
export default function ProtectedAdminRoute() {
  const location = useLocation();
  const [status, setStatus] = useState("checking"); // "checking" | "ok" | "denied"

  useEffect(() => {
    // Fast path: no local token at all
    if (!authService.isAuthenticated()) {
      setStatus("denied");
      return;
    }

    // Server-side token verification
    authService
      .me()
      .then(() => setStatus("ok"))
      .catch(() => {
        authService.clear();
        setStatus("denied");
      });
  }, [location.pathname]);

  if (status === "checking") {
    // Minimal blank screen — no admin UI flash
    return null;
  }

  if (status === "denied") {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
