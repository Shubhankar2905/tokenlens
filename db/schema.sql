-- Run once in the Neon SQL Editor on the database used by TokenLens.
CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  result jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES reports(id),
  email varchar(254) NOT NULL,
  company varchar(100),
  role varchar(100),
  monthly_spend_band varchar(30),
  interest varchar(20) NOT NULL,
  email_sent boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS request_admissions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  endpoint text NOT NULL CHECK (endpoint IN ('intake', 'leads')),
  ip_hash text NOT NULL,
  reserved_microdollars integer NOT NULL DEFAULT 0 CHECK (reserved_microdollars >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admissions_endpoint_time ON request_admissions(endpoint, created_at);
CREATE INDEX IF NOT EXISTS admissions_ip_time ON request_admissions(endpoint, ip_hash, created_at);

-- A single transaction checks limits and reserves capacity before any external API call.
-- All app instances use the same database. Transaction locks prevent parallel overspending.
CREATE OR REPLACE FUNCTION tokenlens_admit(p_endpoint text, p_ip_hash text, p_reserve_budget boolean)
RETURNS text LANGUAGE plpgsql AS $$
DECLARE
  current_time_value timestamptz;
  ip_limit integer;
  reserved_total bigint;
BEGIN
  IF p_endpoint NOT IN ('intake', 'leads') OR p_ip_hash IS NULL THEN
    RAISE EXCEPTION 'Invalid admission';
  END IF;

  -- One lock per endpoint: especially important for the global intake budget.
  PERFORM pg_advisory_xact_lock(hashtext('tokenlens-admission-' || p_endpoint)::bigint);
  current_time_value := clock_timestamp();
  ip_limit := CASE WHEN p_endpoint = 'intake' THEN 5 ELSE 3 END;

  DELETE FROM request_admissions
    WHERE endpoint = p_endpoint AND created_at <= current_time_value - interval '25 hours';

  IF (SELECT count(*) FROM request_admissions
      WHERE endpoint = p_endpoint AND ip_hash = p_ip_hash
      AND created_at > current_time_value - interval '1 minute') >= ip_limit THEN
    RETURN 'rate-limit';
  END IF;

  IF p_endpoint = 'intake' AND p_reserve_budget THEN
    -- $0.05 worst-case reservation per call, $5 global cap. The 25-hour window
    -- is deliberately conservative and includes an extra hour for delayed billing.
    SELECT coalesce(sum(reserved_microdollars), 0) INTO reserved_total
      FROM request_admissions WHERE endpoint = 'intake';
    IF reserved_total + 50000 > 5000000 THEN
      INSERT INTO request_admissions(endpoint, ip_hash, created_at) VALUES (p_endpoint, p_ip_hash, current_time_value);
      RETURN 'budget-limit';
    END IF;
  END IF;

  INSERT INTO request_admissions(endpoint, ip_hash, reserved_microdollars, created_at)
    VALUES (p_endpoint, p_ip_hash, CASE WHEN p_endpoint = 'intake' AND p_reserve_budget THEN 50000 ELSE 0 END, current_time_value);
  RETURN 'allowed';
END;
$$;
