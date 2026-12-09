-- PostgreSQL only, important when the database lives inside a Supabase project.
-- Supabase publishes every table of the "public" schema through its generated REST API.
-- With Row Level Security enabled and no policy, that API returns nothing for this table,
-- so the only way to the data is our Java backend. The backend connects as the table
-- owner, and Row Level Security does not apply to the owner.
alter table backend_tasks enable row level security;
alter table backend_task_events enable row level security;
