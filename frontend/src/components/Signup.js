import React, { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ClipboardList, Lock, Mail, Mic, User, UserPlus } from "lucide-react";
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

const MIN_PASSWORD_LENGTH = 6;

const highlights = [
  {
    icon: UserPlus,
    title: "1. Create your account",
    text: "Your name, email and a password are all you need"
  },
  {
    icon: ClipboardList,
    title: "2. Share your details",
    text: "Fill in a short personal and medical history form"
  },
  {
    icon: Mic,
    title: "3. Take the assessment",
    text: "Answer by voice, with your guardian beside you"
  }
];

const STRENGTH_LEVELS = [
  { label: "Too short", color: "bg-gray-300", text: "text-gray-500" },
  { label: "Weak", color: "bg-red-500", text: "text-red-600" },
  { label: "Fair", color: "bg-amber-500", text: "text-amber-600" },
  { label: "Good", color: "bg-blue-500", text: "text-blue-600" },
  { label: "Strong", color: "bg-green-500", text: "text-green-600" }
];

// 0 = too short to use, 1-4 = weak to strong
const getPasswordStrength = (password) => {
  if (password.length < MIN_PASSWORD_LENGTH) return 0;

  const extras = [
    password.length >= 10,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password)
  ].filter(Boolean).length;

  return Math.min(4, 1 + extras);
};

const validate = ({ name, email, password, confirmPassword }) => {
  const errors = {};
  if (!name.trim()) {
    errors.name = "Enter your full name";
  }
  if (!email.trim()) {
    errors.email = "Enter your email address";
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (!confirmPassword) {
    errors.confirmPassword = "Re-enter your password";
  } else if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords don't match";
  }
  return errors;
};

const Signup = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: ""
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const isSlow = useSlowRequest(isLoading);
  const navigate = useNavigate();

  const { name, email, password, confirmPassword } = formData;
  const strength = getPasswordStrength(password);

  // Wake the backend while the user is typing so creating the account is quick
  useEffect(() => {
    api.get("/health").catch(() => {});
  }, []);

  if (getSession()) {
    return <Navigate to="/dashboard" replace />;
  }

  const onChange = (e) => {
    const { name: field, value } = e.target;
    setFormData({ ...formData, [field]: value });
    setFieldErrors({ ...fieldErrors, [field]: "" });
    setError("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();

    const errors = validate(formData);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsLoading(true);
    setError("");

    try {
      const res = await api.post(
        "/auth/signup",
        { name: name.trim(), email: email.trim(), password },
        { timeout: 90000 }
      );
      // The signup response already carries a token, so go straight to the dashboard
      saveSession(res.data);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed. Please try again."));
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="It takes less than a minute to get started"
      panelTitle="Three steps to your assessment"
      panelText="Set up an account, tell us a little about yourself, and answer a short set of spoken questions."
      highlights={highlights}
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {error && <AuthAlert>{error}</AuthAlert>}
      {isSlow && (
        <AuthAlert type="info">
          The server is waking up. The first request can take up to a minute, please keep this page open.
        </AuthAlert>
      )}

      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <AuthField
          id="name"
          label="Full name"
          icon={User}
          type="text"
          value={name}
          onChange={onChange}
          error={fieldErrors.name}
          placeholder="Your full name"
          autoComplete="name"
          autoFocus
        />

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
        />

        <div>
          <PasswordField
            id="password"
            label="Password"
            icon={Lock}
            value={password}
            onChange={onChange}
            error={fieldErrors.password}
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            autoComplete="new-password"
          />
          {password && (
            <div className="mt-2 flex items-center gap-3" aria-live="polite">
              <div className="flex flex-1 gap-1.5">
                {[1, 2, 3, 4].map((level) => (
                  <span
                    key={level}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-200 ${
                      strength >= level ? STRENGTH_LEVELS[strength].color : "bg-gray-200"
                    }`}
                  ></span>
                ))}
              </div>
              <span className={`w-16 text-right text-xs font-medium ${STRENGTH_LEVELS[strength].text}`}>
                {STRENGTH_LEVELS[strength].label}
              </span>
            </div>
          )}
        </div>

        <PasswordField
          id="confirmPassword"
          label="Confirm password"
          icon={Lock}
          value={confirmPassword}
          onChange={onChange}
          error={fieldErrors.confirmPassword}
          placeholder="Re-enter your password"
          autoComplete="new-password"
        />

        <div className="pt-1">
          <AuthSubmit isLoading={isLoading} loadingText="Creating account...">
            Create Account
          </AuthSubmit>
        </div>
      </form>
    </AuthLayout>
  );
};

export default Signup;
