-- Migration : 20260507_waitlist.sql

CREATE TABLE IF NOT EXISTS public.waitlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  invoice_count text, -- 'less_10', '10_50', '50_200', 'more_200'
  price_limit text, -- '14.99', '19.99', '29.99', 'no_limit'
  created_at timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE public.waitlist ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert (public waitlist)
CREATE POLICY "Anyone can join waitlist" ON public.waitlist FOR INSERT WITH CHECK (true);
