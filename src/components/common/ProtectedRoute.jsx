/**
 * ProtectedRoute.jsx — Route Access Guard
 * -----------------------------------------
 * This component wraps any page that requires authentication.
 * It runs two checks before rendering the page:
 *
 * CHECK 1 — Is the user logged in?
 *   No → redirect to /login
 *
 * CHECK 2 — Does the user have the required role? (optional)
 *   No → redirect to /dashboard with an "unauthorized" flag
 *   Yes → render the page normally
 *
 * Usage in App.jsx:
 *   <ProtectedRoute allowedRoles={["admin", "doctor"]}>
 *     <SomePage />
 *   </ProtectedRoute>
 *
 * If no allowedRoles prop is passed, only login check is enforced.
 */

import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, hasRole } = useAuth();
  const location = useLocation();

  // CHECK 1: Not logged in → send to login, remember where they were going
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // CHECK 2: Logged in but wrong role → send to dashboard
  if (allowedRoles && !hasRole(allowedRoles)) {
    return <Navigate to="/dashboard" state={{ unauthorized: true }} replace />;
  }

  // All checks passed → render the requested page
  return children;
};

export default ProtectedRoute;
