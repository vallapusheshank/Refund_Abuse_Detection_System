import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    return res.data;
  },

  requestLoginOtp: async (email) => {
    const res = await api.post("/auth/request-login-otp", { email });
    return res.data;
  },

  verifyLoginOtp: async (email, otp) => {
    const res = await api.post("/auth/verify-login-otp", { email, otp });
    return res.data;
  },

  forgotPassword: async (email) => {
    const res = await api.post("/auth/forgot-password", { email });
    return res.data;
  },

  resetPassword: async (email, otp, newPassword) => {
    const res = await api.post("/auth/reset-password", {
      email,
      otp,
      new_password: newPassword,
    });
    return res.data;
  },
};

export const predictionApi = {
  predict: async (payload) => {
    const res = await api.post("/predict", payload);
    return res.data;
  },

  getHistory: async (limit = 20) => {
    const res = await api.get(`/history?limit=${limit}`);
    return res.data;
  },

  getMetrics: async () => {
    const res = await api.get("/metrics");
    return res.data;
  },

  updateDecision: async (predictionId, status, note = "") => {
    const res = await api.put(`/decision/${predictionId}`, {
      status,
      note,
    });
    return res.data;
  },
};

export default api;