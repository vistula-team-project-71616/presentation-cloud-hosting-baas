// Tests of architecture A. There is no backend code of ours to test, but the
// Row Level Security policies and the constraints in supabase/schema.sql ARE code,
// and they are the only protection of the data. These tests call the real project
// exactly as a browser would: with the publishable key and, where needed, a user token.
//
// Run (Node.js 20 or newer):   node --test architecture-a-supabase/tests/policies.test.mjs
//
// Every run signs up two new users with random addresses and a random password,
// so "Confirm email" must be switched off in the project. The users stay in the
// project afterwards; deleting a user needs the secret key, which a test that
// runs with public values must not have.
//
// Supabase Auth checks the address and refuses "example.com" with the error
// email_address_invalid, so the default below is a public disposable-mail domain.
// No message is sent while "Confirm email" is off. Use TEST_EMAIL_DOMAIN to change it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "../config.js";

const TASKS = `${SUPABASE_URL}/rest/v1/tasks`;
const COLUMNS = "id,user_id,title,status";
const RETURN_ROWS = "return=representation";
const EMAIL_DOMAIN = process.env.TEST_EMAIL_DOMAIN ?? "mailinator.com";

// PostgreSQL error codes that the API passes on
const RLS_VIOLATION = "42501";
const CHECK_VIOLATION = "23514";

async function call(method, url, { token, body, prefer } = {}) {
  const headers = { apikey: SUPABASE_PUBLISHABLE_KEY };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (prefer) headers.Prefer = prefer;
  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

async function signUp(name) {
  const email = `${name}-${randomUUID().slice(0, 8)}@${EMAIL_DOMAIN}`;
  const answer = await call("POST", `${SUPABASE_URL}/auth/v1/signup`, {
    body: { email, password: randomUUID() },
  });
  assert.equal(answer.status, 200, `sign-up failed: ${JSON.stringify(answer.data)}`);
  assert.ok(answer.data.access_token, 'sign-up returned no session: switch off "Confirm email" in the project');
  return { id: answer.data.user.id, token: answer.data.access_token };
}

const anna = await signUp("anna");
const ben = await signUp("ben");
let annasTask;

test("an anonymous caller reads nothing", async () => {
  const answer = await call("GET", `${TASKS}?select=${COLUMNS}`);
  assert.equal(answer.status, 200);
  assert.deepEqual(answer.data, []);
});

test("an anonymous caller cannot add a task", async () => {
  const answer = await call("POST", TASKS, { body: { title: "From nobody" } });
  assert.equal(answer.status, 401);
  assert.equal(answer.data.code, RLS_VIOLATION);
});

test("a user adds a task and the database sets the owner", async () => {
  const answer = await call("POST", `${TASKS}?select=${COLUMNS}`, {
    token: anna.token,
    body: { title: "Anna's task" },
    prefer: RETURN_ROWS,
  });
  assert.equal(answer.status, 201);
  annasTask = answer.data[0];
  assert.equal(annasTask.user_id, anna.id);
  assert.equal(annasTask.status, "TODO");
});

test("a user reads only their own tasks", async () => {
  const forAnna = await call("GET", `${TASKS}?select=${COLUMNS}`, { token: anna.token });
  assert.equal(forAnna.status, 200);
  assert.ok(forAnna.data.length >= 1);
  assert.ok(forAnna.data.every((row) => row.user_id === anna.id));

  const forBen = await call("GET", `${TASKS}?select=${COLUMNS}&id=eq.${annasTask.id}`, { token: ben.token });
  assert.equal(forBen.status, 200);
  assert.deepEqual(forBen.data, []);
});

test("a user cannot add a task for another user", async () => {
  const answer = await call("POST", TASKS, {
    token: ben.token,
    body: { title: "Planted by Ben", user_id: anna.id },
  });
  assert.equal(answer.status, 403);
  assert.equal(answer.data.code, RLS_VIOLATION);
});

test("a user cannot change another user's task", async () => {
  const answer = await call("PATCH", `${TASKS}?id=eq.${annasTask.id}&select=${COLUMNS}`, {
    token: ben.token,
    body: { status: "DONE" },
    prefer: RETURN_ROWS,
  });
  // not an error: the policy hides the row, so the statement changes nothing
  assert.equal(answer.status, 200);
  assert.deepEqual(answer.data, []);

  const check = await call("GET", `${TASKS}?select=${COLUMNS}&id=eq.${annasTask.id}`, { token: anna.token });
  assert.equal(check.data[0].status, "TODO");
});

test("a user cannot delete another user's task", async () => {
  const answer = await call("DELETE", `${TASKS}?id=eq.${annasTask.id}&select=${COLUMNS}`, {
    token: ben.token,
    prefer: RETURN_ROWS,
  });
  assert.equal(answer.status, 200);
  assert.deepEqual(answer.data, []);

  const check = await call("GET", `${TASKS}?select=${COLUMNS}&id=eq.${annasTask.id}`, { token: anna.token });
  assert.equal(check.data.length, 1);
});

test("a user cannot give a task to another user", async () => {
  const answer = await call("PATCH", `${TASKS}?id=eq.${annasTask.id}`, {
    token: anna.token,
    body: { user_id: ben.id },
  });
  assert.equal(answer.status, 403);
  assert.equal(answer.data.code, RLS_VIOLATION);
});

test("the database rejects an empty title", async () => {
  const answer = await call("POST", TASKS, { token: anna.token, body: { title: "   " } });
  assert.equal(answer.status, 400);
  assert.equal(answer.data.code, CHECK_VIOLATION);
});

test("the database rejects an unknown status", async () => {
  const answer = await call("POST", TASKS, { token: anna.token, body: { title: "Task", status: "LATER" } });
  assert.equal(answer.status, 400);
  assert.equal(answer.data.code, CHECK_VIOLATION);
});

test("a user changes and deletes their own task", async () => {
  const changed = await call("PATCH", `${TASKS}?id=eq.${annasTask.id}&select=${COLUMNS}`, {
    token: anna.token,
    body: { status: "DONE" },
    prefer: RETURN_ROWS,
  });
  assert.equal(changed.status, 200);
  assert.equal(changed.data[0].status, "DONE");

  const removed = await call("DELETE", `${TASKS}?id=eq.${annasTask.id}&select=${COLUMNS}`, {
    token: anna.token,
    prefer: RETURN_ROWS,
  });
  assert.equal(removed.status, 200);
  assert.equal(removed.data.length, 1);

  const check = await call("GET", `${TASKS}?select=${COLUMNS}&id=eq.${annasTask.id}`, { token: anna.token });
  assert.deepEqual(check.data, []);
});
