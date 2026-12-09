// The user interface of the task manager. This file is the same in both
// architectures. It knows nothing about Supabase or about the Java backend:
// every request goes through the "api" object from api.js.
import { api } from "./api.js";

const $ = (id) => document.getElementById(id);

const STATUS_LABELS = { TODO: "to do", IN_PROGRESS: "in progress", DONE: "done" };

// ---------- messages ----------

function showMessage(text, kind) {
  const box = $("message");
  box.textContent = text;
  box.className = "message " + kind;
  box.hidden = false;
}

function hideMessage() {
  $("message").hidden = true;
}

function showError(error) {
  let text = error.status ? `HTTP ${error.status} – ${error.message}` : error.message;
  if (error.code) {
    text += `\nError code: ${error.code}`;
  }
  for (const [field, message] of Object.entries(error.fieldErrors ?? {})) {
    text += `\n${field}: ${message}`;
  }
  showMessage(text, "error");
}

// Runs an action and shows its error in the message bar instead of the console.
async function run(action) {
  hideMessage();
  try {
    await action();
  } catch (error) {
    console.error(error);
    showError(error);
  }
}

// ---------- request log ----------

api.onRequest = ({ method, url, status }) => {
  const row = document.createElement("tr");
  const cells = [method, url, String(status)];
  const classes = ["", "url", typeof status === "number" && status < 400 ? "ok" : "failed"];
  cells.forEach((text, index) => {
    const cell = document.createElement("td");
    cell.textContent = text;
    cell.className = classes[index];
    row.append(cell);
  });
  $("request-log").prepend(row);
};

$("clear-log").addEventListener("click", () => $("request-log").replaceChildren());

// ---------- tasks ----------

function renderTask(task) {
  const item = document.createElement("li");
  if (task.status === "DONE") {
    item.className = "done";
  }

  const text = document.createElement("div");
  text.className = "text";

  // textContent, never innerHTML: a title like <script>... is shown as text, not executed.
  const title = document.createElement("div");
  title.className = "title";
  title.textContent = task.title;

  const details = document.createElement("div");
  details.className = "details";
  const parts = [];
  if (task.description) parts.push(task.description);
  if (task.dueDate) parts.push("due " + task.dueDate);
  details.textContent = parts.join(" · ");

  text.append(title, details);

  const status = document.createElement("select");
  for (const [value, label] of Object.entries(STATUS_LABELS)) {
    status.append(new Option(label, value, false, value === task.status));
  }
  status.addEventListener("change", () => run(async () => {
    await api.update(task.id, { ...task, status: status.value });
    await loadTasks();
  }));

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "danger";
  remove.textContent = "Delete";
  remove.addEventListener("click", () => run(async () => {
    await api.remove(task.id);
    await loadTasks();
  }));

  item.append(text, status, remove);
  return item;
}

async function loadTasks() {
  const canLoad = !api.requiresAuth || api.currentUser() !== null;
  const tasks = canLoad ? await api.list($("filter").value || null) : [];
  $("task-list").replaceChildren(...tasks.map(renderTask));
  $("empty").hidden = tasks.length > 0;
  $("empty").textContent = canLoad ? "No tasks to show." : "Sign in to see your tasks.";
}

$("task-form").addEventListener("submit", (event) => {
  event.preventDefault();
  run(async () => {
    await api.create({
      title: $("task-title").value,
      description: $("task-description").value,
      dueDate: $("task-due").value || null,
      status: "TODO",
    });
    $("task-form").reset();
    await loadTasks();
  });
});

$("filter").addEventListener("change", () => run(loadTasks));

// ---------- sign in (only when the architecture has users) ----------

function renderAuth() {
  const user = api.currentUser();
  $("auth-form").hidden = user !== null;
  $("auth-user").hidden = user === null;
  $("auth-user-email").textContent = user?.email ?? "";
}

function credentials() {
  return [$("auth-email").value.trim(), $("auth-password").value];
}

if (api.requiresAuth) {
  $("auth-panel").hidden = false;

  $("auth-form").addEventListener("submit", (event) => {
    event.preventDefault();
    run(async () => {
      await api.signIn(...credentials());
      $("auth-password").value = "";
      renderAuth();
      await loadTasks();
    });
  });

  $("sign-up").addEventListener("click", () => {
    if (!$("auth-form").reportValidity()) return;
    run(async () => {
      const note = await api.signUp(...credentials());
      renderAuth();
      await loadTasks();
      if (note) showMessage(note, "info");
    });
  });

  $("sign-out").addEventListener("click", () => run(async () => {
    await api.signOut();
    renderAuth();
    await loadTasks();
  }));
}

// ---------- error handling demo ----------

for (const demo of api.errorDemos) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "secondary";
  button.textContent = demo.label;
  button.addEventListener("click", () => run(async () => {
    const note = await demo.run();
    showMessage(note ?? "The request did not fail.", "info");
  }));
  $("error-demos").append(button);
}

// ---------- start ----------

$("architecture-name").textContent = api.name;
$("architecture-description").textContent = api.description;
document.title = "Task Manager – " + api.name;

if (api.configError) {
  showMessage(api.configError, "error");
} else {
  renderAuth();
  run(loadTasks);
}
