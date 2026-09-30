import axios from "axios";
import { getToken, clearSession, SESSION_EXPIRED_EVENT } from "./session";

// Set REACT_APP_API_URL (e.g. http://localhost:5000) to point the app at another backend
export const API_URL = (
  process.env.REACT_APP_API_URL || "https://alzheimeric-webapp.onrender.com"
).replace(/\/+$/, "");

const api = axios.create({ baseURL: `${API_URL}/api` });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers["x-auth-token"] = token;
  }
  return config;
});

// A 401 from anything other than the login/signup calls means the session is no longer valid
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    if (error.response?.status === 401 && !/^\/auth\/(login|signup)/.test(url)) {
      clearSession();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  }
);

// Turns an axios error into a message that is safe to show to the user
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (error.response) {
    const data = error.response.data;
    if (data && typeof data === "object") {
      return data.msg || data.error || data.message || data.errors?.[0]?.msg || fallback;
    }
    return fallback;
  }
  if (error.code === "ECONNABORTED") {
    return "The server took too long to respond. Please try again.";
  }
  return "Can't reach the server. Check your internet connection and try again.";
};

export default api;
