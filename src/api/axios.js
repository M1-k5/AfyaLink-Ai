/**
 * axios.js — API Client Configuration
 * -------------------------------------
 * This file creates a pre-configured Axios instance for all API calls.
 * Instead of writing the full URL and headers every time, components
 * import this and just call api.get("/endpoint") or api.post("/endpoint").
 *
 * What it handles automatically:
 * - Base URL: reads from .env so you can switch dev/prod without code changes
 * - JWT Token: attaches the auth token to every request header
 * - 401 Errors: auto-redirects to /login if session expires
 */

import axios from "axios";

// Create a custom axios instance with base configuration
const api = axios.create({
  // Base URL from environment variable (set in .env file)
  // In development: http://127.0.0.1:8000/api
  // In production: your deployed Django URL
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api",

  // Default headers for all requests
  headers: {
    "Content-Type": "application/json",
  },

  // Timeout after 15 seconds (important for slow mobile connections)
  timeout: 15000,
});

// ─────────────────────────────────────────────────────
// REQUEST INTERCEPTOR
// Runs before every API call — attaches the JWT token
// ─────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    // Read token from localStorage (stored by AuthContext on login)
    const token = localStorage.getItem("referral_token");

    if (token) {
      // Django expects: Authorization: Bearer <token>
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ─────────────────────────────────────────────────────
// RESPONSE INTERCEPTOR
// Runs after every API response — handles auth errors globally
// ─────────────────────────────────────────────────────
api.interceptors.response.use(
  // Success: just pass the response through
  (response) => response,

  // Error: check if it's a 401 (session expired / invalid token)
  (error) => {
    if (error.response?.status === 401) {
      // Clear stale session data
      localStorage.removeItem("referral_token");
      localStorage.removeItem("referral_user");

      // Redirect to login page
      window.location.href = "/login";
    }

    // For all other errors, let the calling component handle them
    return Promise.reject(error);
  }
);

export default api;
