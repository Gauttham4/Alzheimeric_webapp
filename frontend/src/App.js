import React, { useEffect } from "react";
import { BrowserRouter as Router, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import AuthPage from "./components/AuthPage";
import Signup from "./components/Signup";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import PatientQueryForm from "./components/PatientQueryForm";
import Quiz from "./components/quiz";
import PatientQueriesPage from "./components/PatientQueriesPage";
import ProtectedRoute from "./components/ProtectedRoute";
import { SESSION_EXPIRED_EVENT } from "./session";

// Sends the user back to the login page when the API reports that their session is no longer valid
const SessionWatcher = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const onExpired = () => navigate("/login", { replace: true, state: { expired: true } });
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [navigate]);

  return null;
};

const App = () => (
  <Router>
    <div>
      <SessionWatcher />
      <Routes>
        <Route path="/" element={<AuthPage />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/patient-queries" element={<ProtectedRoute role="doctor"><PatientQueriesPage /></ProtectedRoute>} />
        {/* Fixed: Changed route to match what Quiz component expects */}
        <Route path="/patient-form" element={<ProtectedRoute><PatientQueryForm /></ProtectedRoute>} />
        <Route path="/quiz" element={<ProtectedRoute><Quiz /></ProtectedRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  </Router>
);

export default App;
