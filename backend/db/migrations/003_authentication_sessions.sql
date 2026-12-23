BEGIN;
CREATE TABLE IF NOT EXISTS auth_sessions (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  token_hash char(64) UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  ip_address inet,
  user_agent text
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_idx ON auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx ON auth_sessions(expires_at);
INSERT INTO permissions(permission_key,description) VALUES
 ('dashboard.view','View business dashboard'),
 ('inventory.view','View inventory'),('inventory.manage','Manage inventory'),
 ('sales.view','View sales'),('sales.manage','Manage sales and payments'),
 ('procurement.view','View procurement'),('procurement.manage','Manage procurement'),
 ('customers.view','View customers'),('customers.manage','Manage customers'),
 ('finance.view','View financial records'),('finance.manage','Manage financial records'),
 ('payroll.view','View payroll'),('payroll.manage','Manage payroll'),
 ('users.manage','Create and manage user accounts'),('audit.view','View audit records'),
 ('reports.view','View reports'),('settings.manage','Manage system settings')
ON CONFLICT(permission_key) DO NOTHING;
-- Director is the executive role. Other roles receive only operational permissions later,
-- after the company confirms its staff access policy.
INSERT INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r CROSS JOIN permissions p WHERE r.name='Director'
ON CONFLICT DO NOTHING;
INSERT INTO schema_migrations(version) VALUES ('003_authentication_sessions') ON CONFLICT(version) DO NOTHING;
COMMIT;
