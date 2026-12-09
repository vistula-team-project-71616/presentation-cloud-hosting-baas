# A07 – Cloud Hosting and Backend-as-a-Service

Technical presentation for the course **Team Project – IT** (Vistula University).
Track: **advanced** – theory, two runnable versions of the same application, a code walkthrough, architecture and tests.

## Authors and contributions

- **Student ID 73196** – GitHub: [vistula-team-project-73196](https://github.com/vistula-team-project-73196)
  Hosting part of the presentation (static hosting, backend and database hosting, TLS), the CORS and configuration slides, narration and recording of the video, maintenance of this repository.
- **Student ID 71616** – GitHub: `[vistula-team-project-71616](https://github.com/vistula-team-project-71616)`
  Backend-as-a-Service part of the presentation (Supabase, generated REST, API keys, Row Level Security), architecture diagrams, review of the slides, speaker notes and references.

Both authors agreed on the outline and the comparison of the two architectures together. AI tools were used to help prepare the slides and speaker notes, as permitted by the course rules; the authors checked the content against the official documentation listed below.

## Links

**73196:**

- GitHub repository: https://github.com/vistula-team-project-73196/presentation-cloud-hosting-baas
- YouTube recording: `TODO: add the link after upload (unlisted is fine)`
- PowerPoint: [presentation.pptx](presentation.pptx) – direct URL: https://github.com/vistula-team-project-73196/presentation-cloud-hosting-baas/blob/main/presentation.pptx

**71616:**
- GitHub repository: [https://github.com/vistula-team-project-71616/presentation-cloud-hosting-baas]
- YouTube recording: `TODO: add the link after upload (unlisted is fine)`
- PowerPoint: [presentation.pptx](presentation.pptx) – direct URL: https://github.com/vistula-team-project-73196/presentation-cloud-hosting-baas/blob/main/presentation.pptx

## Learning objectives

After watching the presentation, a viewer should be able to:

1. Tell static hosting from backend hosting and say which part of a web application needs which.
2. Describe what a Backend-as-a-Service platform provides, using Supabase as the example.
3. Explain the two kinds of Supabase API keys and how Row Level Security protects data when the browser talks to the data service directly.
4. Explain what TLS and CORS do – and what they do not do.
5. Compare a BaaS architecture with a custom Java REST backend and justify a choice between them.

## Contents and timestamps

The timestamps below are planned from the length of the speaker notes. `TODO: replace them with the real timestamps after recording.`

- 00:00 Introduction: the problem, learning objectives and plan (slides 1–3)
- 04:40 Part 1 – Hosting: three parts of a web application, static hosting and its limits, hosting a backend, hosting a database, TLS and HTTPS (slides 4–9)
- 15:40 Part 2 – Backend-as-a-Service: what BaaS is, inside a Supabase project, generated REST, publishable and secret keys, Row Level Security, the authentication boundary, a `fetch` example (slides 10–16)
- 29:00 Part 3 – Two architectures: browser to BaaS, custom Java backend, one request through both, where secrets live, CORS, configuration, error handling, comparison, when to choose which (slides 17–25)
- 46:20 Part 4 – Wrap-up: six common mistakes, summary and references (slides 26–27)

## Materials in this repository

- [`presentation.pptx`](presentation.pptx) – the editable slides. Every slide has complete speaker notes, and the notes are the text of the narration.
- [`doc/`](doc/) – the architecture diagrams from the slides, exported as images:
  - [`doc/supabase-components.png`](doc/supabase-components.png) – the components of a Supabase project
  - [`doc/authentication-boundary.png`](doc/authentication-boundary.png) – the trusted and untrusted sides, and the login flow
  - [`doc/architecture-a-baas.png`](doc/architecture-a-baas.png) – architecture A: static frontend and Supabase
  - [`doc/architecture-b-java-backend.png`](doc/architecture-b-java-backend.png) – architecture B: static frontend, Java REST API and PostgreSQL

## The example used in the presentation

The whole presentation follows one small example, a task manager (list, add, complete and delete tasks), built in two ways:

- **Architecture A** – a static frontend (for example on GitHub Pages) that calls the Supabase REST API directly with the publishable key and the user's token. Row Level Security policies in PostgreSQL decide which rows each user can read or change.
- **Architecture B** – the same frontend calling our own Java REST API (controller → service → repository), which is the only component that connects to PostgreSQL. Secrets stay in environment variables on the server.

Both versions are in this repository and can be run; see the next section.

## Demo applications

The user interface is the same in both versions: `index.html`, `styles.css` and `app.js` are identical files. Only `api.js` and `config.js` differ, and they decide where the requests go. The page shows a log of every HTTP request it sends, so the two request paths can be compared side by side.

- [`architecture-a-supabase/`](architecture-a-supabase/) – static frontend that calls Supabase directly.
  - [`api.js`](architecture-a-supabase/api.js) – sign in through Supabase Auth and the calls to the generated REST API, written with plain `fetch`
  - [`config.js`](architecture-a-supabase/config.js) – project URL and publishable key (both public)
  - [`supabase/schema.sql`](architecture-a-supabase/supabase/schema.sql) – the table and the Row Level Security policies
- [`architecture-b-java-backend/`](architecture-b-java-backend/) – the same frontend and our own REST API.
  - [`frontend/api.js`](architecture-b-java-backend/frontend/api.js) – the calls to our API
  - [`backend/`](architecture-b-java-backend/backend/) – Spring Boot application: controller → service → repository, SQL through JDBC, validation, JSON error answers, CORS from configuration
  - [`backend/src/test/`](architecture-b-java-backend/backend/src/test/java/com/example/taskmanager/TaskApiTests.java) – 18 API tests that run against an in-memory SQL database
  - [`backend/.env.example`](architecture-b-java-backend/backend/.env.example) – the environment variables of the backend, with placeholders
- [`tools/static-server.mjs`](tools/static-server.mjs) – a small static file server for the local run

### Requirements

- Java 21 (Gradle is downloaded by the wrapper)
- Node.js 18 or newer, only for the local static server
- A free Supabase project, only for architecture A

### Run architecture B (Java backend)

No setup is needed: with no environment variables the backend uses an in-memory H2 database.

```
cd architecture-b-java-backend/backend
./gradlew bootRun
```

On Windows use `gradlew.bat bootRun`. The API listens on http://localhost:8080 (try http://localhost:8080/api/tasks). In a second terminal, from the root of the repository:

```
node tools/static-server.mjs architecture-b-java-backend/frontend 5502
```

Open http://localhost:5502.

To see CORS block a request, serve the same frontend on another port (`... frontend 5599`) and open http://localhost:5599: the page's origin is not in the backend's list, so the browser refuses the answer. The list is the `APP_CORS_ALLOWED_ORIGINS` environment variable.

To connect the backend to a hosted PostgreSQL database instead of H2, set the variables from [`backend/.env.example`](architecture-b-java-backend/backend/.env.example) before starting it. The table is created on startup.

Run the tests:

```
cd architecture-b-java-backend/backend
./gradlew test
```

### Run architecture A (Supabase)

1. Create a project at https://supabase.com.
2. In the dashboard open the SQL Editor and run [`architecture-a-supabase/supabase/schema.sql`](architecture-a-supabase/supabase/schema.sql).
3. Copy the project URL and the publishable key into [`architecture-a-supabase/config.js`](architecture-a-supabase/config.js).
4. For a demo without confirmation emails, switch off "Confirm email" in Authentication → Sign In / Providers → Email.
5. From the root of the repository:

```
node tools/static-server.mjs architecture-a-supabase 5501
```

Open http://localhost:5501, sign up and add tasks. Sign up as a second user in a private window to see that each user gets only their own rows.

### Screenshots

The screenshots in [`doc/screenshots/`](doc/screenshots/) were taken from the running applications and are the ones used on the slides. Files that start with `b-` show architecture B:

- [`b-02-page.png`](doc/screenshots/b-02-page.png) – the whole page with tasks and the request log
- [`b-05-log-crud.png`](doc/screenshots/b-05-log-crud.png) – the request log after creating and changing tasks
- [`b-11-error-message.png`](doc/screenshots/b-11-error-message.png) to [`b-14-error-message.png`](doc/screenshots/b-14-error-message.png) – the four error demos
- [`b-20-cors-page.png`](doc/screenshots/b-20-cors-page.png) – the same frontend opened from an origin that the backend does not allow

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
