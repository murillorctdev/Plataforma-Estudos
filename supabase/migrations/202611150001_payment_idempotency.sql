BEGIN;
ALTER TABLE app_private.payments ADD COLUMN "accessExpiresAt" timestamptz;

-- Preserve the existing period for payments processed before this migration.
UPDATE app_private.payments p
SET "accessExpiresAt" = COALESCE(u."planExpiresAt",
  COALESCE(p."paymentDate", p."createdAt") +
    CASE WHEN u.plan = 'anual' THEN interval '365 days' ELSE interval '31 days' END)
FROM app_private.users u
WHERE p.user_id = u._id
  AND p.status IN ('PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED');

CREATE TABLE app_private.asaas_webhook_events (
  id text PRIMARY KEY,
  event text NOT NULL,
  "processedAt" timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE app_private.asaas_webhook_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON app_private.asaas_webhook_events FROM anon, authenticated;
COMMIT;
