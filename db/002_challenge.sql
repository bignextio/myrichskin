-- 30-day challenge: settings, slots and written entries. Run after schema.sql.
BEGIN;
CREATE TABLE public.mrs_challenges (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- the newest row is the current challenge
  created_at timestamptz NOT NULL DEFAULT now(),
  open boolean NOT NULL DEFAULT false,
  slots int NOT NULL DEFAULT 100 CHECK (slots BETWEEN 1 AND 10000),
  starts_at timestamptz NOT NULL,
  prize_on boolean NOT NULL DEFAULT false,
  prize_name text NOT NULL DEFAULT '' CHECK (char_length(prize_name) <= 80),
  prize_paise int NOT NULL DEFAULT 0 CHECK (prize_paise >= 0)
);
CREATE TABLE public.mrs_entries (
  challenge_id int NOT NULL REFERENCES public.mrs_challenges(id),
  slot int NOT NULL CHECK (slot >= 1),
  token text NOT NULL UNIQUE REFERENCES public.mrs_leads(token) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  entry text CHECK (char_length(entry) <= 1500),
  entered_at timestamptz,
  PRIMARY KEY (challenge_id, slot) -- two people can never hold the same slot
);
ALTER TABLE public.mrs_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mrs_entries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mrs_challenges, public.mrs_entries FROM anon, authenticated;
GRANT ALL ON public.mrs_challenges, public.mrs_entries TO service_role;
COMMIT;
