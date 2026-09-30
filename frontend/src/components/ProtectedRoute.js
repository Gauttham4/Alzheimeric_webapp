import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getSession } from "../session";

// Sends visitors without a valid login to /login, and users without the right role to the dashboard
const ProtectedRoute = ({ children, role }) => {
  const location = useLocation();
  const session = getSession();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (role && session.role !== role) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
