BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version text PRIMARY KEY,
  applied_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS accounting_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  base_currency char(3) NOT NULL DEFAULT 'UGX',
  fiscal_year_start_month smallint NOT NULL DEFAULT 1 CHECK (fiscal_year_start_month BETWEEN 1 AND 12),
  inventory_cost_method text NOT NULL DEFAULT 'weighted_average' CHECK (inventory_cost_method IN ('weighted_average')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO accounting_settings (id, base_currency, fiscal_year_start_month, inventory_cost_method)
VALUES (1, 'UGX', 1, 'weighted_average')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(12) NOT NULL UNIQUE,
  name varchar(120) NOT NULL,
  account_type text NOT NULL CHECK (account_type IN ('asset','liability','equity','income','expense')),
  normal_balance text NOT NULL CHECK (normal_balance IN ('debit','credit')),
  parent_code varchar(12),
  is_control boolean NOT NULL DEFAULT false,
  is_system boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT accounts_parent_fk FOREIGN KEY (parent_code) REFERENCES accounts(code) DEFERRABLE INITIALLY DEFERRED
);
CREATE INDEX IF NOT EXISTS accounts_type_idx ON accounts(account_type);

CREATE TABLE IF NOT EXISTS journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_number varchar(40) NOT NULL UNIQUE,
  entry_date date NOT NULL,
  memo varchar(500) NOT NULL,
  source_type varchar(40) NOT NULL DEFAULT 'manual',
  source_reference varchar(100),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','posted','void')),
  created_by varchar(120),
  posted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS journal_entries_date_idx ON journal_entries(entry_date);
CREATE INDEX IF NOT EXISTS journal_entries_status_idx ON journal_entries(status);

CREATE TABLE IF NOT EXISTS journal_lines (
  id bigserial PRIMARY KEY,
  journal_id uuid NOT NULL REFERENCES journal_entries(id) ON DELETE RESTRICT,
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  description varchar(300),
  debit numeric(18,2) NOT NULL DEFAULT 0 CHECK (debit >= 0),
  credit numeric(18,2) NOT NULL DEFAULT 0 CHECK (credit >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT journal_line_one_side_only CHECK ((debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0))
);
CREATE INDEX IF NOT EXISTS journal_lines_journal_idx ON journal_lines(journal_id);
CREATE INDEX IF NOT EXISTS journal_lines_account_idx ON journal_lines(account_id);

-- A posted journal must have at least two lines and equal debit/credit totals.
CREATE OR REPLACE FUNCTION nexus_assert_posted_journal_balanced() RETURNS trigger AS $$
DECLARE target_id uuid;
DECLARE current_status text;
DECLARE line_count integer;
DECLARE debit_total numeric(18,2);
DECLARE credit_total numeric(18,2);
BEGIN
  IF TG_TABLE_NAME = 'journal_lines' THEN
    IF TG_OP = 'DELETE' THEN target_id := OLD.journal_id; ELSE target_id := NEW.journal_id; END IF;
  ELSE
    IF TG_OP = 'DELETE' THEN target_id := OLD.id; ELSE target_id := NEW.id; END IF;
  END IF;
  SELECT status INTO current_status FROM journal_entries WHERE id = target_id;
  IF current_status = 'posted' THEN
    SELECT count(*), COALESCE(sum(debit),0), COALESCE(sum(credit),0)
      INTO line_count, debit_total, credit_total
      FROM journal_lines WHERE journal_id = target_id;
    IF line_count < 2 OR debit_total <> credit_total THEN
      RAISE EXCEPTION 'Posted journal % is not balanced (lines %, debits %, credits %)', target_id, line_count, debit_total, credit_total;
    END IF;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS journal_lines_balance_check ON journal_lines;
CREATE CONSTRAINT TRIGGER journal_lines_balance_check
AFTER INSERT OR UPDATE OR DELETE ON journal_lines
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
EXECUTE FUNCTION nexus_assert_posted_journal_balanced();
DROP TRIGGER IF EXISTS journal_header_balance_check ON journal_entries;
CREATE CONSTRAINT TRIGGER journal_header_balance_check
AFTER INSERT OR UPDATE OR DELETE ON journal_entries
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
EXECUTE FUNCTION nexus_assert_posted_journal_balanced();

-- Keep a complete, immutable copy of each legacy JSON export before any mapping.
CREATE TABLE IF NOT EXISTS legacy_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_key varchar(80) NOT NULL DEFAULT 'nexusBlessed',
  sha256 char(64) NOT NULL UNIQUE,
  record_counts jsonb NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'staged' CHECK (status IN ('staged','reviewed','mapped','rejected')),
  imported_by varchar(120),
  imported_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE TABLE IF NOT EXISTS audit_log (
  id bigserial PRIMARY KEY,
  actor varchar(120) NOT NULL DEFAULT 'system',
  action varchar(100) NOT NULL,
  entity_type varchar(80) NOT NULL,
  entity_id varchar(120),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log(created_at);

INSERT INTO schema_migrations(version) VALUES ('001_accounting_foundation')
ON CONFLICT (version) DO NOTHING;
COMMIT;
