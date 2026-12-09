// Architecture B: the browser talks only to our own Java REST API.
//
//   data:  GET {backend}/api/tasks  →  controller → service → repository → SQL (JDBC) → database
//
// The frontend and the API live on different origins, so the browser allows
// these requests only because the backend answers with CORS headers.
// This demo backend has no users: everyone who can reach the API sees the same tasks.
import { API_BASE_URL } from "./config.js";

export class ApiError extends Error {
  constructor(status, message, fieldErrors) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// One place that sends every request. rawBody is used only by the error demo.
async function request(method, path, { body, rawBody } = {}) {
  const url = API_BASE_URL + path;
  const hasBody = body !== undefined || rawBody !== undefined;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: hasBody ? { "Content-Type": "application/json" } : {},
      body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
  } catch (error) {
    // fetch fails without a status when the backend is down, and also when the
    // browser blocks the answer because of CORS. JavaScript cannot tell the two
    // apart; the browser console can.
    api.onRequest?.({ method, url, status: "no answer" });
    throw new ApiError(0, "No answer from the backend. It is not running, or the browser blocked the "
      + "request because this page's origin is not in the CORS list of the backend (see the console).");
  }
  api.onRequest?.({ method, url, status: response.status });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    // Our backend answers every error as {status, error, message, fieldErrors}.
    throw new ApiError(response.status, data?.message ?? response.statusText, data?.fieldErrors);
  }
  return data;
}

// The API already uses the same field names as the user interface.
function toBody(task) {
  return {
    title: task.title,
    description: task.description || null,
    status: task.status ?? "TODO",
    dueDate: task.dueDate || null,
  };
}

export const api = {
  name: "B · Java REST backend",
  description: "Browser → our Spring Boot REST API → SQL over JDBC → database",
  requiresAuth: false,
  configError: null,
  onRequest: null,

  currentUser() {
    return null;
  },

  list(status) {
    return request("GET", "/api/tasks" + (status ? `?status=${status}` : ""));
  },

  create(task) {
    return request("POST", "/api/tasks", { body: toBody(task) });
  },

  update(id, task) {
    return request("PUT", `/api/tasks/${id}`, { body: toBody(task) });
  },

  remove(id) {
    return request("DELETE", `/api/tasks/${id}`);
  },

  // Requests that must fail. The page shows what the server answers.
  errorDemos: [
    {
      label: "Empty title",
      // The validation rules of TaskRequest reject it before any SQL runs.
      run: () => request("POST", "/api/tasks", { body: { title: "   " } }),
    },
    {
      label: "Unknown status",
      run: () => request("POST", "/api/tasks", { body: { title: "Task", status: "LATER" } }),
    },
    {
      label: "Task that does not exist",
      run: () => request("GET", "/api/tasks/999999"),
    },
    {
      label: "Broken JSON",
      run: () => request("POST", "/api/tasks", { rawBody: '{"title":' }),
    },
  ],
};
