BEGIN;
-- Explicit least-privilege defaults. Director retains the complete permission set.
INSERT INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r JOIN permissions p ON p.permission_key IN ('users.manage','settings.manage','audit.view')
WHERE r.name='Administrator' ON CONFLICT DO NOTHING;
INSERT INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r JOIN permissions p ON p.permission_key IN ('dashboard.view','inventory.view','inventory.manage','sales.view','sales.manage','procurement.view','procurement.manage','customers.view','customers.manage','reports.view')
WHERE r.name='Manager' ON CONFLICT DO NOTHING;
INSERT INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r JOIN permissions p ON p.permission_key IN ('dashboard.view','finance.view','finance.manage','reports.view')
WHERE r.name='Accountant' ON CONFLICT DO NOTHING;
INSERT INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r JOIN permissions p ON p.permission_key IN ('dashboard.view','sales.view','sales.manage','customers.view','customers.manage')
WHERE r.name='Sales Officer' ON CONFLICT DO NOTHING;
INSERT INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r JOIN permissions p ON p.permission_key IN ('dashboard.view','inventory.view','inventory.manage','procurement.view','procurement.manage')
WHERE r.name='Storekeeper' ON CONFLICT DO NOTHING;
INSERT INTO role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM roles r JOIN permissions p ON p.permission_key IN ('dashboard.view','payroll.view','payroll.manage')
WHERE r.name='HR Officer' ON CONFLICT DO NOTHING;
INSERT INTO schema_migrations(version) VALUES ('004_employee_account_management') ON CONFLICT(version) DO NOTHING;
COMMIT;
