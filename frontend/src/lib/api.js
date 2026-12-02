import { bootstrap } from "./bootstrap";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

let csrfToken =
  document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") ||
  bootstrap.csrf_token ||
  "";

export function setCsrfToken(token) {
  if (!token) return;
  csrfToken = token;
  const meta = document.querySelector('meta[name="csrf-token"]');
  if (meta) meta.setAttribute("content", token);
}

export function getCsrfToken() {
  return csrfToken;
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data || {};
  }
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    throw new ApiError(
      data.message || `Request failed with status ${response.status}.`,
      response.status,
      data,
    );
  }
  return data;
}

async function request(path, { method = "GET", body, headers = {} } = {}) {
  const options = {
    method,
    credentials: "include",
    headers: { Accept: "application/json", ...headers },
  };

  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    options.headers["X-CSRF-Token"] = csrfToken;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new ApiError("Network error. Please check your connection and try again.", 0, {});
  }

  return parseResponse(response);
}

function queryString(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const rendered = query.toString();
  return rendered ? `?${rendered}` : "";
}

export const api = {
  async config() {
    const data = await request("/api/config");
    if (data.csrf_token) setCsrfToken(data.csrf_token);
    return data;
  },

  async chat(message) {
    const data = await request("/api/chat", {
      method: "POST",
      body: { message },
    });
    if (data.csrf_token) setCsrfToken(data.csrf_token);
    return data;
  },

  async resetChat() {
    return request("/api/chat/reset", { method: "POST" });
  },

  async submitLead(payload) {
    return request("/api/leads", { method: "POST", body: payload });
  },

  async adminSession() {
    const data = await request("/api/admin/session");
    if (data.csrf_token) setCsrfToken(data.csrf_token);
    return data;
  },

  async adminLogin(credentials) {
    const data = await request("/api/admin/login", {
      method: "POST",
      body: credentials,
    });
    if (data.csrf_token) setCsrfToken(data.csrf_token);
    return data;
  },

  async adminLogout() {
    const data = await request("/admin/logout", {
      method: "POST",
      body: {},
      headers: { "X-Requested-With": "fetch" },
    });
    if (data.csrf_token) setCsrfToken(data.csrf_token);
    return data;
  },

  async dashboard(params) {
    return request(`/api/admin/dashboard${queryString(params)}`);
  },

  async adminCourses() {
    return request("/api/admin/courses");
  },

  async createCourse(payload) {
    return request("/api/admin/courses", { method: "POST", body: payload });
  },

  async updateCourse(id, payload) {
    return request(`/api/admin/courses/${id}`, { method: "PUT", body: payload });
  },

  async deleteCourse(id) {
    return request(`/api/admin/courses/${id}`, { method: "DELETE", body: {} });
  },

  async leadDetail(id) {
    return request(`/admin/api/leads/${id}`);
  },

  async retryEmail(id) {
    return request(`/admin/leads/${id}/retry-email`, {
      method: "POST",
      headers: { "X-Requested-With": "fetch" },
    });
  },
};
