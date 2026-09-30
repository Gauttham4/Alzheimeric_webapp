import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, ArrowRight, Brain, CheckCircle, Eye, EyeOff, Info, Loader2 } from "lucide-react";

// Shared page shell for the sign in and sign up screens
const AuthLayout = ({ title, subtitle, panelTitle, panelText, highlights = [], footer, children }) => (
  <div className="min-h-screen flex bg-slate-50">
    {/* Brand panel */}
    <aside className="hidden lg:flex lg:w-[46%] relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-indigo-900 text-white">
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-400 rounded-full opacity-20 blur-3xl"></div>
      <div className="absolute -bottom-32 -right-20 w-[28rem] h-[28rem] bg-teal-300 rounded-full opacity-10 blur-3xl"></div>
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)",
          backgroundSize: "28px 28px"
        }}
      ></div>

      <div className="relative z-10 flex flex-col justify-between gap-10 w-full p-12 xl:p-16">
        <Link to="/" className="flex items-center gap-3 w-fit">
          <span className="w-12 h-12 bg-white/10 ring-1 ring-white/25 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <Brain className="w-7 h-7" />
          </span>
          <span>
            <span className="block text-xl font-bold leading-tight">AlzPredict</span>
            <span className="block text-xs text-blue-200">Early Detection Platform</span>
          </span>
        </Link>

        <div className="max-w-md">
          <h2 className="text-4xl xl:text-5xl font-bold leading-tight">{panelTitle}</h2>
          <p className="mt-5 text-lg text-blue-100 leading-relaxed">{panelText}</p>

          <ul className="mt-10 space-y-5">
            {highlights.map(({ icon: Icon, title: itemTitle, text }) => (
              <li key={itemTitle} className="flex items-start gap-4">
                <span className="w-11 h-11 flex-shrink-0 bg-white/10 ring-1 ring-white/20 rounded-xl flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </span>
                <span>
                  <span className="block font-semibold">{itemTitle}</span>
                  <span className="block text-sm text-blue-100">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-blue-200">Developed under Puducherry Technological University (PTU)</p>
      </div>
    </aside>

    {/* Form side */}
    <main className="flex-1 flex flex-col min-w-0">
      <div className="flex items-center justify-between px-6 sm:px-10 py-5">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </Link>
        <Link to="/" className="flex lg:hidden items-center gap-2">
          <span className="w-9 h-9 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
            <Brain className="w-5 h-5 text-white" />
          </span>
          <span className="font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            AlzPredict
          </span>
        </Link>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 sm:px-10 pb-12">
        <div className="w-full max-w-md animate-fade-up">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">{title}</h1>
          <p className="mt-2 text-gray-600">{subtitle}</p>

          <div className="mt-8">{children}</div>

          {footer && <p className="mt-8 text-center text-sm text-gray-600">{footer}</p>}
        </div>
      </div>
    </main>
  </div>
);

const ALERT_STYLES = {
  error: { box: "bg-red-50 border-red-200 text-red-800", icon: AlertCircle, iconColor: "text-red-500" },
  info: { box: "bg-blue-50 border-blue-200 text-blue-800", icon: Info, iconColor: "text-blue-500" },
  success: { box: "bg-green-50 border-green-200 text-green-800", icon: CheckCircle, iconColor: "text-green-500" }
};

export const AuthAlert = ({ type = "error", children }) => {
  const { box, icon: Icon, iconColor } = ALERT_STYLES[type];

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${box} ${
        type === "error" ? "animate-shake" : ""
      }`}
    >
      <Icon className={`w-5 h-5 flex-shrink-0 ${iconColor}`} />
      <span>{children}</span>
    </div>
  );
};

export const AuthField = ({ id, label, icon: Icon, error, hint, trailing, ...inputProps }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-gray-700 mb-1.5">
      {label}
    </label>
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
      <input
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`block w-full rounded-xl border bg-white py-3 pl-11 ${
          trailing ? "pr-12" : "pr-4"
        } text-gray-900 placeholder-gray-400 shadow-sm transition focus:outline-none focus:ring-4 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
            : "border-gray-300 hover:border-gray-400 focus:border-blue-500 focus:ring-blue-100"
        }`}
        {...inputProps}
      />
      {trailing}
    </div>
    {error ? (
      <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
        {error}
      </p>
    ) : (
      hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>
    )}
  </div>
);

export const PasswordField = (props) => {
  const [visible, setVisible] = useState(false);

  return (
    <AuthField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 px-3.5 flex items-center text-gray-400 hover:text-gray-600 rounded-r-xl focus:outline-none focus-visible:text-blue-600"
        >
          {visible ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
        </button>
      }
    />
  );
};

export const AuthSubmit = ({ isLoading, loadingText, children }) => (
  <button
    type="submit"
    disabled={isLoading}
    className="group w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3.5 font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-200 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none"
  >
    {isLoading ? (
      <>
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>{loadingText}</span>
      </>
    ) : (
      <>
        <span>{children}</span>
        <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
      </>
    )}
  </button>
);

// True once a request has been pending for a while. The backend sleeps when idle and needs time to wake up.
export const useSlowRequest = (isLoading, delay = 6000) => {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setIsSlow(false);
      return undefined;
    }
    const timer = setTimeout(() => setIsSlow(true), delay);
    return () => clearTimeout(timer);
  }, [isLoading, delay]);

  return isSlow;
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default AuthLayout;
