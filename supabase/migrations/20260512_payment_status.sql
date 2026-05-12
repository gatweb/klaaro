-- Migration: 20260512_payment_status.sql
ALTER TABLE public.invoices ADD COLUMN IF NOT EXISTS 
  payment_status text CHECK (payment_status IN ('paid', 'unpaid')) DEFAULT 'unpaid';
