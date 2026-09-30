const TOKEN_KEY = "token";
const USER_ID_KEY = "userId";

export const SESSION_EXPIRED_EVENT = "session-expired";

const decodeToken = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload));
  } catch (err) {
    return null;
  }
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);

// Returns { token, userId, role } for a logged-in user, or null if there is no usable token
export const getSession = () => {
  const token = getToken();
  if (!token) return null;

  const payload = decodeToken(token);
  if (!payload?.user) return null;
  if (payload.exp && payload.exp * 1000 <= Date.now()) return null;

  return { token, userId: payload.user.id, role: payload.user.role };
};

export const saveSession = ({ token, userId }) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_ID_KEY, userId);
};

export const clearSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_ID_KEY);
};
