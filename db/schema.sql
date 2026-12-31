-- myrichskin tables. Run once in the Supabase SQL editor (its own project, or Axiom's: names don't clash).
-- Row level security is on with no policies, so only the server's service role key can read or write.
BEGIN;
CREATE TABLE public.mrs_leads (
  token text PRIMARY KEY CHECK (token ~ '^[0-9a-f]{48}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  consent_at timestamptz NOT NULL,
  profile jsonb NOT NULL CHECK (octet_length(profile::text) <= 4000),
  source jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (octet_length(source::text) <= 4000),
  name text CHECK (char_length(name) <= 80),
  phone text CHECK (phone ~ '^[6-9][0-9]{9}$'),
  email text CHECK (char_length(email) <= 200),
  checkout_at timestamptz,
  paid_at timestamptz,
  items text[] NOT NULL DEFAULT '{}',
  progress jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (octet_length(progress::text) <= 60000)
);
CREATE INDEX mrs_leads_created_idx ON public.mrs_leads (created_at DESC);
CREATE TABLE public.mrs_payments (
  order_id text PRIMARY KEY,
  token text NOT NULL REFERENCES public.mrs_leads(token) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  amount_paise int NOT NULL CHECK (amount_paise > 0),
  items text[] NOT NULL,
  status text NOT NULL DEFAULT 'created' CHECK (status IN ('created','failed','captured','refunded')),
  payment_id text UNIQUE,
  captured_at timestamptz
);
CREATE INDEX mrs_payments_token_idx ON public.mrs_payments (token);
CREATE INDEX mrs_payments_captured_idx ON public.mrs_payments (captured_at DESC);
CREATE TABLE public.mrs_appointments (
  id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  day date NOT NULL,
  slot text NOT NULL CHECK (char_length(slot) <= 20),
  name text NOT NULL CHECK (char_length(name) <= 80),
  phone text NOT NULL CHECK (phone ~ '^[6-9][0-9]{9}$'),
  topic text NOT NULL DEFAULT '' CHECK (char_length(topic) <= 500),
  lang text NOT NULL DEFAULT 'en',
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','confirmed','done','cancelled'))
);
-- One booking per time slot.
CREATE UNIQUE INDEX mrs_appointments_slot_uq ON public.mrs_appointments (day, slot) WHERE status <> 'cancelled';
ALTER TABLE public.mrs_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mrs_appointments, public.mrs_leads, public.mrs_payments FROM anon, authenticated;
GRANT ALL ON public.mrs_appointments, public.mrs_leads, public.mrs_payments TO service_role;
COMMIT;
