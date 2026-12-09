# A07 – Cloud Hosting and Backend-as-a-Service

Technical presentation for the course **Team Project – IT** (Vistula University), advanced track.

One small task manager, built twice. In **architecture A** a static frontend talks directly to Supabase (Backend-as-a-Service). In **architecture B** the same frontend talks to our own Java REST backend, which is the only component that connects to the SQL database. The presentation explains the theory, walks through the code of both versions, runs them, breaks them on purpose and compares the results.

## Authors and contributions

- **Student ID 73196** – GitHub: [vistula-team-project-73196](https://github.com/vistula-team-project-73196)
  TODO: confirm the description. Parts 1, 3, 6 and 8 of the presentation (hosting, the two architectures in theory, the Java backend, tests and deployment); the Spring Boot backend with its tests, the container image and the GitHub Actions workflows; maintenance of this repository.
  Git history: the commits of `vistula-team-project-73196` in this repository.
- **Student ID 71616** – GitHub: [vistula-team-project-71616](https://github.com/vistula-team-project-71616)
  TODO: confirm the description. Parts 2, 4, 5 and 7 of the presentation (Backend-as-a-Service, the shared demo application, the Supabase version, the comparison); the Supabase project with its table and Row Level Security policies; review of the slides and speaker notes.
  Git history: [pull request #1](https://github.com/vistula-team-project-73196/presentation-cloud-hosting-baas/pull/1), which connects architecture A to the Supabase project.

Both authors agreed on the outline and on the comparison of the two architectures together. AI tools were used to prepare the slides, the speaker notes, the source code and the narration, as the course rules permit. The narration of the recording is generated from the speaker notes with a text-to-speech tool, so the notes in `presentation.pptx` match the recording word for word. The authors ran every demonstrated project themselves; all screenshots and terminal output on the slides come from real runs.

## Links

**73196:**
- GitHub repository: https://github.com/vistula-team-project-73196/presentation-cloud-hosting-baas
- YouTube recording (group has received permission to publish video on OneDrive):
https://vistulaedu-my.sharepoint.com/:f:/g/personal/yrovnia1_stu_vistula_edu_pl/IgCYXkmNsY9rTJHIh2aJq5kbAe-eOA6_-2e32Xr1YE2IVd8?e=b5ZdE9
- PowerPoint: [presentation.pptx](presentation.pptx) – direct URL: https://github.com/vistula-team-project-73196/presentation-cloud-hosting-baas/blob/main/presentation.pptx
- Hosted demo (both frontends): `TODO: GitHub Pages URL`
- Hosted backend of architecture B: `TODO: backend URL`

**71616:**
- GitHub repository: https://github.com/vistula-team-project-71616/presentation-cloud-hosting-baas
- YouTube recording (group has received permission to publish video on OneDrive):
https://vistulaedu-my.sharepoint.com/:f:/g/personal/yrovnia1_stu_vistula_edu_pl/IgCYXkmNsY9rTJHIh2aJq5kbAe-eOA6_-2e32Xr1YE2IVd8?e=b5ZdE9
- PowerPoint: [presentation.pptx](presentation.pptx) – direct URL: https://github.com/vistula-team-project-71616/presentation-cloud-hosting-baas/blob/main/presentation.pptx

## Learning objectives

After watching the presentation, a viewer should be able to:

1. Tell static hosting from backend hosting and say which part of a web application needs which.
2. Describe what a Backend-as-a-Service platform provides, using Supabase as the example.
3. Explain the two kinds of Supabase API keys and how Row Level Security protects data when the browser talks to the data service directly.
4. Explain what TLS and CORS do – and what they do not do.
5. Compare a BaaS architecture with a custom Java REST backend and justify a choice between them.
6. Read, run and test both versions of the demo application from this repository.

## Contents and timestamps

`TODO: replace with the real timestamps of the final recording.`

- Introduction: the problem, learning objectives and plan
- Part 1 – Hosting: three parts of a web application, static hosting and its limits, hosting a backend, hosting a database, TLS and HTTPS
- Part 2 – Backend-as-a-Service: what BaaS is, inside a Supabase project, generated REST, publishable and secret keys, Row Level Security, the authentication boundary
- Part 3 – Two architectures: browser to BaaS, custom Java backend, one request through both, secrets, CORS, configuration, error handling, comparison
- Part 4 – The demo application: the repository, one page and two adapters, the shared code
- Part 5 – Architecture A in practice: the table and the policies, the adapter, the running application
- Part 6 – Architecture B in practice: the four layers, errors, configuration, CORS, the running application
- Part 7 – Side by side: request paths, rules, secrets, JDBC and generated REST, errors, numbers
- Part 8 – Tests and deployment: backend tests, policy tests, GitHub Actions, hosting
- Wrap-up: common mistakes, summary and references

## Application overview

**Purpose.** A task manager: list the tasks, add a task with a title, an optional description and an optional due date, change its status (to do, in progress, done), filter by status, delete. The application is simple on purpose, so the presentation can focus on where each part runs, who can reach it and where the secrets live.

**Architecture.** Diagrams: [architecture A](doc/architecture-a-baas.png), [architecture B](doc/architecture-b-java-backend.png), [the components of a Supabase project](doc/supabase-components.png), [the authentication boundary](doc/authentication-boundary.png).

- **Architecture A:** browser → Supabase Auth and generated REST API (PostgREST) → PostgreSQL with Row Level Security. No server code of ours.
- **Architecture B:** browser → Spring Boot REST API (controller → service → repository) → SQL over JDBC → H2 locally, PostgreSQL when hosted.

**Components.**

```text
presentation-cloud-hosting-baas/
├── README.md, presentation.pptx
├── architecture-a-supabase/
│   ├── index.html, styles.css, app.js   shared user interface
│   ├── api.js, config.js                adapter A: Supabase Auth and REST with plain fetch
│   ├── supabase/schema.sql              the table and four Row Level Security policies
│   └── tests/policies.test.mjs          tests of the policies through the public API
├── architecture-b-java-backend/
│   ├── frontend/                        the same user interface with adapter B
│   └── backend/                         Spring Boot project, tests, Dockerfile, requests.http
├── tools/                               static file server for the local run, start page of the hosted demo
├── doc/                                 diagrams and screenshots
└── .github/workflows/                   backend tests and deployment of the frontends
```

**Design decisions.**

- One user interface for both versions. `index.html`, `styles.css` and `app.js` are identical files in both folders; only `api.js` and `config.js` differ. Every difference in behaviour therefore comes from the architecture and not from different frontend code.
- The page shows a log of every HTTP request it sends, so the two request paths can be compared without the developer tools of the browser.
- Adapter A uses plain `fetch` instead of the Supabase client library, so every request and every header is visible.
- The backend uses JDBC (`JdbcClient`) and hand-written SQL instead of JPA, so the SQL can be compared with what Supabase generates from a URL.
- All configuration of the backend comes from environment variables with safe defaults. With no variables set it runs on an in-memory H2 database, so a clean checkout starts with one command and needs no secret.
- Every error of the backend has the same JSON shape; details such as SQL errors stay in the server log.

**Limitations.**

- The backend of architecture B has no user accounts. Everybody who can reach the API works with the same list of tasks. CORS limits which web pages may call it from a browser, but that is not authentication.
- With the default H2 database the data of architecture B lives in memory and is lost when the backend stops. The hosted backend uses PostgreSQL.
- In GitHub Actions the backend tests run on H2 in PostgreSQL mode. Running them on a real PostgreSQL is a manual step (see [Automated tests](#automated-tests)).
- The policy tests of architecture A sign up two new users on every run, and those users stay in the project.
- Free hosting plans sleep when idle: the first request to the hosted backend can take about a minute.

## Prerequisites and setup

- **Java 21** for the backend. Spring Boot 4.0.3; Gradle 9.3.1 is downloaded by the wrapper.
- **Node.js 20 or newer** for the local static file server and for the policy tests. No packages have to be installed.
- **A free Supabase project** for architecture A.
- Docker is optional, only for building the container image.

### Architecture B: run locally

```
cd architecture-b-java-backend/backend
./gradlew bootRun
```

On Windows use `gradlew.bat bootRun`. Expected output: `Tomcat started on port 8080` and `Started TaskManagerApplication`. The API is at http://localhost:8080/api/tasks, and http://localhost:8080/api/info answers `{"database":"H2","application":"task-manager-backend"}`.

In a second terminal, from the root of the repository:

```
node tools/static-server.mjs architecture-b-java-backend/frontend 5502
```

Open http://localhost:5502.

### Architecture B: configuration

Every value comes from an environment variable; [`backend/.env.example`](architecture-b-java-backend/backend/.env.example) lists them with placeholders.

- `DB_URL`, `DB_USER`, `DB_PASSWORD` – the JDBC address and the credentials of the database. Default: in-memory H2.
- `SPRING_PROFILES_ACTIVE=postgres` – for a PostgreSQL database: enables Row Level Security on the tables of the backend and limits the connection pool.
- `APP_CORS_ALLOWED_ORIGINS` – origins of the frontends that may call the API from a browser, separated by commas. Default: `http://localhost:5502`.
- `PORT` – port of the HTTP server. Default: 8080.

The tables are created on startup if they do not exist ([`schema.sql`](architecture-b-java-backend/backend/src/main/resources/schema.sql)).

### Architecture A: set up and run

1. Create a project at https://supabase.com.
2. In the dashboard open the SQL Editor and run [`architecture-a-supabase/supabase/schema.sql`](architecture-a-supabase/supabase/schema.sql).
3. Copy the project URL and the publishable key into [`architecture-a-supabase/config.js`](architecture-a-supabase/config.js). Both values are public.
4. For a demo without confirmation emails, switch off "Confirm email" in the e-mail provider settings of Supabase Auth.
5. From the root of the repository:

```
node tools/static-server.mjs architecture-a-supabase 5501
```

Open http://localhost:5501, sign up and add tasks. Sign up as a second user in a private window to see that each user gets only their own rows.

## API and database

### REST API of architecture B

- `GET /api/tasks` – all tasks, newest first. Optional filter: `?status=TODO`, `IN_PROGRESS` or `DONE`. Answers 200.
- `GET /api/tasks/{id}` – one task. 200, or 404 if it does not exist.
- `POST /api/tasks` – create. 201 with a `Location` header and the created task.
- `PUT /api/tasks/{id}` – replace. 200, or 404.
- `DELETE /api/tasks/{id}` – delete. 204, or 404.
- `GET /api/info` – the name of the database product the backend is connected to.

Request body of `POST` and `PUT`: `title` (required, at most 100 characters), `description` (optional, at most 1000 characters), `status` (optional, default `TODO`), `dueDate` (optional, `YYYY-MM-DD`). The client cannot set `id` or `createdAt`.

Example, taken from a real run:

```
$ curl -i -X POST http://localhost:8080/api/tasks \
    -H "Content-Type: application/json" \
    -d '{"title":"Created with curl","description":"No browser involved","dueDate":"2026-12-10"}'

HTTP/1.1 201
Location: /api/tasks/5
Content-Type: application/json

{"id":5,"title":"Created with curl","description":"No browser involved","status":"TODO","dueDate":"2026-12-10","createdAt":"2026-12-09T13:15:28.754643+01:00"}
```

Every error has the same shape:

```
{"status":400,"error":"Bad Request","message":"Validation failed","fieldErrors":{"title":"Title is required"}}
{"status":404,"error":"Not Found","message":"Task 999999 was not found","fieldErrors":{}}
```

- 400 – a validation rule is broken (with a message per field), the body is not readable JSON, the status is unknown, or an id or filter has a wrong type.
- 404 – no task with this id.
- 503 – the database cannot be reached.

The file [`backend/requests.http`](architecture-b-java-backend/backend/requests.http) contains all these requests, including the error cases and two CORS preflight requests, ready to run from IntelliJ IDEA.

### Database of architecture B

One table, created by [`schema.sql`](architecture-b-java-backend/backend/src/main/resources/schema.sql); the same statement runs on H2 and on PostgreSQL. The `CHECK` constraints repeat the validation of the Java code as a second line of defence. The SQL statements are in [`TaskRepository.java`](architecture-b-java-backend/backend/src/main/java/com/example/taskmanager/TaskRepository.java); all values are passed as named parameters.

### Database and API of architecture A

[`supabase/schema.sql`](architecture-a-supabase/supabase/schema.sql) creates the table `tasks` with a foreign key to the users of Supabase Auth (`user_id`, filled in by the database from the token), `CHECK` constraints for the title and the status, and four Row Level Security policies: a signed-in user can read, add, change and delete only their own rows; an anonymous caller matches no policy.

The API is generated by Supabase from the table. The adapter sends these requests, each with the `apikey` header (publishable key) and, after sign-in, `Authorization: Bearer <user token>`:

- `POST /auth/v1/signup`, `POST /auth/v1/token?grant_type=password`, `POST /auth/v1/logout` – sign up, sign in, sign out
- `GET /rest/v1/tasks?select=…&order=created_at.desc&status=eq.DONE` – list, with an optional filter
- `POST /rest/v1/tasks` – create; the body has no `user_id`
- `PATCH /rest/v1/tasks?id=eq.42` and `DELETE /rest/v1/tasks?id=eq.42` – change and delete

`TODO: add the error answers of the generated API measured in the demo.`

## Verification and deployment

### Automated tests

Architecture B has 18 API tests ([`TaskApiTests.java`](architecture-b-java-backend/backend/src/test/java/com/example/taskmanager/TaskApiTests.java)). They start the whole application with an in-memory SQL database and send HTTP requests through every layer: create, read, update, delete, the filter, validation errors, 404 answers and CORS preflight requests.

```
cd architecture-b-java-backend/backend
./gradlew test
```

Actual result: `tests: 18, failures: 0, errors: 0, skipped: 0`; the whole class takes a few seconds. The same command runs in GitHub Actions on every push that touches the backend ([workflow](.github/workflows/backend-tests.yml), [runs](https://github.com/vistula-team-project-73196/presentation-cloud-hosting-baas/actions/workflows/backend-tests.yml)).

By default the tests use H2. The same 18 tests also pass on a real PostgreSQL; we checked it with PostgreSQL 17 in Docker. To repeat it, start a database and point the tests to it:

```
docker run -d --name pg-test -e POSTGRES_PASSWORD=local-only -p 5433:5432 postgres:17
export SPRING_PROFILES_ACTIVE=postgres DB_URL=jdbc:postgresql://localhost:5433/postgres DB_USER=postgres DB_PASSWORD=local-only
./gradlew cleanTest test
```

On Windows set the four variables with `$env:NAME = "value"` and run `gradlew.bat cleanTest test`. In the same check the application created its table as an ordinary database role, kept the tasks across a restart, and a second role with full privileges on the table could read no rows, because row level security is enabled and no policy exists.

Architecture A has no backend code of ours, but its policies are code. [`tests/policies.test.mjs`](architecture-a-supabase/tests/policies.test.mjs) calls the real project as a browser would, with two freshly signed-up users, and checks that each user can reach only their own rows, that an anonymous caller reaches nothing and that the database rejects invalid tasks.

```
node --test architecture-a-supabase/tests/policies.test.mjs
```

`TODO: actual result of the policy tests.`

### Manual scenario

1. Start architecture B as described above and open http://localhost:5502.
2. Add three tasks, one of them with a due date. Each appears at the top of the list.
3. Change the status of one task to done: it is crossed out. Set the filter to done: only this task is shown.
4. Reload the page: the tasks are still there, because they come from the backend.
5. Delete a task.
6. Press the four buttons of the error handling demo and read the answers of the server in the message bar: 400 with a field message, 400, 404, 400.
7. Look at the request log at the bottom of the page: every action above is one request to `http://localhost:8080/api/tasks`, followed by a `GET` that reloads the list.
8. Serve the same frontend on another port (`node tools/static-server.mjs architecture-b-java-backend/frontend 5599`) and open http://localhost:5599: the page reports that the backend gave no answer, and the console of the browser shows that CORS blocked the request, because this origin is not in `APP_CORS_ALLOWED_ORIGINS`.
9. Repeat steps 2 to 7 with architecture A on http://localhost:5501 after signing up. The request log now shows requests to the Supabase project. Sign up as a second user in a private window: the list is empty, because each user sees only their own rows.

### Deployment

- **Frontends:** the workflow [`pages.yml`](.github/workflows/pages.yml) publishes both frontends on GitHub Pages after every push to `main`: architecture A under `/a/`, architecture B under `/b/`, and a start page with two links. One-time setup: repository Settings → Pages → Source: GitHub Actions.
- **Backend:** the [`Dockerfile`](architecture-b-java-backend/backend/Dockerfile) builds a container image for any host that runs containers. The host supplies `PORT`, and we set `APP_CORS_ALLOWED_ORIGINS` and the `DB_*` variables in its settings; nothing secret is in the repository or in the image.

```
cd architecture-b-java-backend/backend
docker build -t task-manager-backend .
docker run -p 8080:8080 -e APP_CORS_ALLOWED_ORIGINS=http://localhost:5502 task-manager-backend
```

`TODO: where the backend is hosted, its public URL and the database it uses.`

### Screenshots

The screenshots in [`doc/screenshots/`](doc/screenshots/) were taken from the running applications and are the ones used on the slides. Files that start with `b-` show architecture B:

- [`b-02-page.png`](doc/screenshots/b-02-page.png) – the whole page with tasks and the request log
- [`b-05-log-crud.png`](doc/screenshots/b-05-log-crud.png) – the request log after creating and changing tasks
- [`b-11-error-message.png`](doc/screenshots/b-11-error-message.png) to [`b-14-error-message.png`](doc/screenshots/b-14-error-message.png) – the four error demos
- [`b-20-cors-page.png`](doc/screenshots/b-20-cors-page.png) – the same frontend opened from an origin that the backend does not allow

`TODO: screenshots of architecture A.`

## References

Official documentation:

- Supabase Docs – REST API: https://supabase.com/docs/guides/api
- Supabase Docs – API keys: https://supabase.com/docs/guides/api/api-keys
- Supabase Docs – Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- PostgREST documentation: https://docs.postgrest.org/
- PostgreSQL – Row Security Policies: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- GitHub Pages documentation: https://docs.github.com/en/pages
- MDN – Cross-Origin Resource Sharing (CORS): https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
- MDN – Transport Layer Security: https://developer.mozilla.org/en-US/docs/Web/Security/Transport_Layer_Security
- Let's Encrypt – How it works: https://letsencrypt.org/how-it-works/
- Spring Framework – CORS: https://docs.spring.io/spring-framework/reference/web/webmvc-cors.html
- The Twelve-Factor App – Config: https://12factor.net/config

Course material:

- Presentation Topics, topic A07: https://vistula.devlabs.pl/grading/?doc=presentation-topics
- Presentation Repository Guide: https://vistula.devlabs.pl/grading/?doc=presentation-repository-guide
