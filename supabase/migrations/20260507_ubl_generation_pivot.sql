-- Nouvelle migration : 20260507_ubl_generation_pivot.sql
-- Remplace l'ancienne migration Storecove

ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS 
  ubl_status text CHECK (ubl_status IN ('draft', 'ubl_generated', 'downloaded', 'archived')) DEFAULT 'draft';

ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS ubl_document_id uuid DEFAULT gen_random_uuid();
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS ubl_generated_at timestamptz;
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS ubl_downloaded_at timestamptz;

-- Table des logs Peppol (Gardée pour tracker les générations)
CREATE TABLE IF NOT EXISTS public.peppol_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL, -- 'generation', 'download'
  payload jsonb,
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
