// Architecture A: the browser talks to Supabase directly. There is no backend of our own.
//
//   sign in:  POST  {project}/auth/v1/token      →  Supabase Auth returns a user token (JWT)
//   data:     GET   {project}/rest/v1/tasks      →  generated REST API (PostgREST) → PostgreSQL
//
// Every request carries two things:
//   apikey: <publishable key>         which application is calling (public, not a secret)
//   Authorization: Bearer <JWT>       which user is calling (private, issued after sign in)
//
// The database checks the user with Row Level Security policies. The Supabase
// client library is not used on purpose: with plain fetch every request is visible.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./config.js";

export class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const SESSION_KEY = "task-manager-a.session";
const TASK_COLUMNS = "id,title,description,status,due_date,created_at";

let session = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null");

function saveSession(authAnswer) {
  session = authAnswer && {
    accessToken: authAnswer.access_token,
    refreshToken: authAnswer.refresh_token,
    expiresAt: Math.floor(Date.now() / 1000) + authAnswer.expires_in,
    email: authAnswer.user.email,
  };
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

// One place that sends every request.
async function request(method, path, { body, headers = {}, withUserToken = true } = {}) {
  const url = SUPABASE_URL + path;
  const allHeaders = { apikey: SUPABASE_PUBLISHABLE_KEY, ...headers };
  if (withUserToken && session) {
    allHeaders.Authorization = "Bearer " + session.accessToken;
  }
  if (body !== undefined) {
    allHeaders["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: allHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    api.onRequest?.({ method, url, status: "no answer" });
    throw new ApiError(0, "No answer from Supabase. Check the address in config.js and the network.");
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
    // The data API answers {code, message, details, hint}; Auth answers {error_code, msg}.
    const message = data?.message ?? data?.msg ?? data?.error_description ?? response.statusText;
    throw new ApiError(response.status, message, data?.code ?? data?.error_code);
  }
  return data;
}

// The user token lives for a limited time. Shortly before it expires, exchange the refresh token for a new one.
async function refreshSessionIfNeeded() {
  if (!session || session.expiresAt - 60 > Date.now() / 1000) {
    return;
  }
  try {
    const answer = await request("POST", "/auth/v1/token?grant_type=refresh_token", {
      body: { refresh_token: session.refreshToken },
      withUserToken: false,
    });
    saveSession(answer);
  } catch (error) {
    saveSession(null);
    throw new ApiError(401, "Your session has expired. Sign in again.");
  }
}

async function data(method, path, options) {
  await refreshSessionIfNeeded();
  return request(method, "/rest/v1/tasks" + path, options);
}

// The table uses snake_case column names, the user interface uses camelCase.
function fromRow(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    dueDate: row.due_date,
    createdAt: row.created_at,
  };
}

function toRow(task) {
  return {
    title: task.title,
    description: task.description || null,
    status: task.status ?? "TODO",
    due_date: task.dueDate || null,
  };
}

// "Prefer: return=representation" asks the API to send back the changed rows.
const RETURN_ROWS = { Prefer: "return=representation" };

function firstRowOrNotFound(rows, id) {
  if (rows.length === 0) {
    // Not an HTTP error: the filter simply matched no row. Either the row does
    // not exist, or Row Level Security hides it from this user.
    throw new ApiError(404, `Task ${id} was not changed: it does not exist or it belongs to another user.`);
  }
  return fromRow(rows[0]);
}

const notConfigured = SUPABASE_URL.includes("YOUR-PROJECT") || SUPABASE_PUBLISHABLE_KEY.includes("YOUR-");

export const api = {
  name: "A · Supabase (BaaS)",
  description: "Browser → Supabase Auth and generated REST API → PostgreSQL with Row Level Security",
  requiresAuth: true,
  configError: notConfigured
    ? "Architecture A is not configured yet. Put the project URL and the publishable key into config.js."
    : null,
  onRequest: null,

  currentUser() {
    return session ? { email: session.email } : null;
  },

  async signIn(email, password) {
    const answer = await request("POST", "/auth/v1/token?grant_type=password", {
      body: { email, password },
      withUserToken: false,
    });
    saveSession(answer);
  },

  // Returns a note for the user when the account still has to be confirmed by email.
  async signUp(email, password) {
    const answer = await request("POST", "/auth/v1/signup", {
      body: { email, password },
      withUserToken: false,
    });
    if (answer.access_token) {
      saveSession(answer);
      return null;
    }
    return "Account created. Confirm the address with the link from the email, then sign in.";
  },

  async signOut() {
    try {
      await request("POST", "/auth/v1/logout");
    } finally {
      saveSession(null);
    }
  },

  async list(status) {
    const filter = status ? `&status=eq.${status}` : "";
    const rows = await data("GET", `?select=${TASK_COLUMNS}&order=created_at.desc${filter}`);
    return rows.map(fromRow);
  },

  async create(task) {
    // user_id is not sent: the database fills it from the token (default auth.uid()).
    const rows = await data("POST", `?select=${TASK_COLUMNS}`, { body: toRow(task), headers: RETURN_ROWS });
    return fromRow(rows[0]);
  },

  async update(id, task) {
    const rows = await data("PATCH", `?id=eq.${id}&select=${TASK_COLUMNS}`, {
      body: toRow(task),
      headers: RETURN_ROWS,
    });
    return firstRowOrNotFound(rows, id);
  },

  async remove(id) {
    const rows = await data("DELETE", `?id=eq.${id}&select=${TASK_COLUMNS}`, { headers: RETURN_ROWS });
    firstRowOrNotFound(rows, id);
  },

  // Requests that must fail. The page shows what the server answers.
  errorDemos: [
    {
      label: "Empty title",
      // No server code of ours validates this. The CHECK constraint of the table does.
      run: () => data("POST", "", { body: { title: "   " } }),
    },
    {
      label: "Task for another user",
      // We try to set the owner ourselves. The insert policy compares it with the token.
      run: () => data("POST", "", {
        body: { title: "Not mine", user_id: "00000000-0000-0000-0000-000000000000" },
      }),
    },
    {
      label: "Change a task that does not exist",
      run: () => api.update(-1, { title: "Nobody home", status: "DONE" }),
    },
    {
      label: "Read without a user token",
      // Only the publishable key is sent. Row Level Security decides what an anonymous caller sees.
      run: async () => {
        const rows = await request("GET", `/rest/v1/tasks?select=${TASK_COLUMNS}`, { withUserToken: false });
        return `The request was accepted and returned ${rows.length} rows. `
          + "With only the publishable key the caller is anonymous, and no policy gives anonymous callers any row.";
      },
    },
  ],
};
