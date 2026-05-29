import { API_BASE_URL } from "../app/config";

const TOKEN_KEY = "citraveller_admin_token";

export const authService = {
  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },
  isAuthenticated() {
    return Boolean(localStorage.getItem(TOKEN_KEY));
  },
  setToken(token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
  async login(credentials) {
    const response = await fetch(`${API_BASE_URL}/admin/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Login failed.");
    }
    this.setToken(data.token);
    return data;
  },
  async logout() {
    try {
      await fetch(`${API_BASE_URL}/admin/logout`, {
        method: "POST",
        credentials: "include",
        headers: this.getToken() ? { Authorization: `Bearer ${this.getToken()}` } : {},
      });
    } finally {
      this.clear();
    }
  },
  async me() {
    const response = await fetch(`${API_BASE_URL}/admin/me`, {
      credentials: "include",
      headers: this.getToken() ? { Authorization: `Bearer ${this.getToken()}` } : {},
    });
    if (!response.ok) throw new Error("Not authenticated");
    const data = await response.json();
    return data.admin;
  },
};
