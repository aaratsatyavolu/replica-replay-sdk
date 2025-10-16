-- Companies (tenants)
create extension if not exists pgcrypto;

CREATE TABLE if not exists companies (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL UNIQUE,
  project_key   text NOT NULL UNIQUE,   -- public
  secret_key    text NOT NULL           -- private (for HMAC later)
);

-- Sessions index (one row per completed session)
CREATE TABLE if not exists sessions (
  id           bigserial PRIMARY KEY,
  company_id   uuid NOT NULL REFERENCES companies(id),
  project_key  text NOT NULL,
  session_id   text NOT NULL,
  started_at   timestamptz NOT NULL,
  ended_at     timestamptz NOT NULL,
  duration_ms  integer NOT NULL,
  url_first    text DEFAULT '',
  url_last     text DEFAULT '',
  events       integer NOT NULL,
  bytes_raw    integer NOT NULL,
  gcs_dt       date NOT NULL,            -- partition day for prefix
  gcs_prefix   text NOT NULL,            -- e.g. PK/dt=YYYY-MM-DD/sessionId=S_42/
  view_url     text DEFAULT ''           -- optional convenience
);

CREATE UNIQUE INDEX if not exists sessions_uk ON sessions(project_key, session_id);
CREATE INDEX if not exists sessions_company_started ON sessions(company_id, started_at);

-- Convenience view
CREATE OR REPLACE VIEW v_sessions AS
SELECT s.*, c.name AS company_name
FROM sessions s
JOIN companies c ON c.id = s.company_id
ORDER BY s.started_at DESC;
