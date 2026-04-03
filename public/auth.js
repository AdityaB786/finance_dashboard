const getToken = () => localStorage.getItem("token") || "";
const setToken = (token) => localStorage.setItem("token", token);
const clearToken = () => localStorage.removeItem("token");

const authRequest = async (url, options = {}) => {
  const headers = options.headers || {};
  if (!headers["Content-Type"] && options.body) {
    headers["Content-Type"] = "application/json";
  }
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "request failed");
  }
  return data;
};

const getMe = async () => {
  return authRequest("/auth/me");
};

const safeLogout = async () => {
  try {
    await authRequest("/auth/logout", { method: "POST" });
  } catch (error) {}
  clearToken();
};
