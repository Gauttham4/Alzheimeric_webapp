import React, { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Lock, Mail, Mic, ShieldCheck, Stethoscope } from "lucide-react";
import api, { getErrorMessage } from "../api";
import { getSession, saveSession } from "../session";
import AuthLayout, {
  AuthAlert,
  AuthField,
  AuthSubmit,
  EMAIL_PATTERN,
  PasswordField,
  useSlowRequest
} from "./AuthLayout";

const highlights = [
  {
    icon: ShieldCheck,
    title: "Private account",
    text: "Your records are visible only to you and the doctors on the platform"
  },
  {
    icon: Mic,
    title: "Voice-based assessment",
    text: "Answer 16 short questions by speaking, in English or Tamil"
  },
  {
    icon: Stethoscope,
    title: "Doctor review",
    text: "Doctors go through your responses in their portal"
  }
];

const validate = ({ email, password }) => {
  const errors = {};
  if (!email.trim()) {
    errors.email = "Enter your email address";
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (!password) {
    errors.password = "Enter your password";
  }
  return errors;
};

const Login = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const isSlow = useSlowRequest(isLoading);
  const navigate = useNavigate();
  const location = useLocation();

  const { email, password } = formData;
  const redirectTo = location.state?.from?.pathname || "/dashboard";

  // Wake the backend while the user is typing so the sign in itself is quick
  useEffect(() => {
    api.get("/health").catch(() => {});
  }, []);

  if (getSession()) {
    return <Navigate to={redirectTo} replace />;
  }

  const onChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    setFieldErrors({ ...fieldErrors, [name]: "" });
    setError(""); // Clear error when user types
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    const errors = validate(formData);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsLoading(true);
    setError("");

    try {
      const res = await api.post("/auth/login", { email: email.trim(), password }, { timeout: 90000 });
      saveSession(res.data);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Sign in failed. Please try again."));
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue to your portal"
      panelTitle="Early detection starts with a simple check-in"
      panelText="Sign in to complete your assessment, update your details, or review your patients."
      highlights={highlights}
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/signup" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline">
            Create one now
          </Link>
        </>
      }
    >
      {location.state?.expired && !error && (
        <AuthAlert type="info">Your session has expired. Please sign in again.</AuthAlert>
      )}
      {error && <AuthAlert>{error}</AuthAlert>}
      {isSlow && (
        <AuthAlert type="info">
          The server is waking up. The first request can take up to a minute, please keep this page open.
        </AuthAlert>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <AuthField
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          value={email}
          onChange={onChange}
          error={fieldErrors.email}
          placeholder="you@example.com"
          autoComplete="email"
          autoFocus
        />

        <PasswordField
          id="password"
          label="Password"
          icon={Lock}
          value={password}
          onChange={onChange}
          error={fieldErrors.password}
          placeholder="Enter your password"
          autoComplete="current-password"
        />

        <div className="pt-1">
          <AuthSubmit isLoading={isLoading} loadingText="Signing in...">
            Sign In
          </AuthSubmit>
        </div>
      </form>
    </AuthLayout>
  );
};

export default Login;
