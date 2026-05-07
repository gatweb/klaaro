-- Nouvelle migration : 20260507_storecove_integration.sql

ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS 
  peppol_status text CHECK (peppol_status IN ('draft', 'sent', 'delivered', 'failed', 'rejected')) DEFAULT 'draft';

ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS storecove_document_id text;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS storecove_sent_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS storecove_delivered_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS storecove_error_message text;

-- Table des logs Peppol
CREATE TABLE IF NOT EXISTS public.peppol_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  payload jsonb,
  storecove_response jsonb,
  created_at timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE public.peppol_logs ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'peppol_logs' AND policyname = 'Users see own peppol logs'
    ) THEN
        CREATE POLICY "Users see own peppol logs" 
          ON public.peppol_logs FOR SELECT 
          USING (auth.uid() = user_id);
    END IF;
END $$;
