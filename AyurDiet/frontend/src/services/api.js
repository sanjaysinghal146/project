import axios from "axios";

// Create axios instance with base URL
// Uses VITE_API_URL from .env when set, falls back to local backend for dev
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080",
});

// Request interceptor: attach Bearer token from localStorage user object
api.interceptors.request.use(
    (config) => {
        try {
            const userStr = localStorage.getItem("user");
            if (userStr) {
                const userObj = JSON.parse(userStr);
                if (userObj.token) {
                    config.headers.Authorization = `Bearer ${userObj.token}`;
                }
            }
        } catch (e) {
            console.warn("Failed to parse user from localStorage", e);
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor: handle 401 Unauthorized globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Clear auth and redirect to login
            localStorage.removeItem("user");
            window.location.href = "/login";
        }
        return Promise.reject(error);
    }
);

export default api;