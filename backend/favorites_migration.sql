-- ============================================
-- FAVORITES TABLE MIGRATION
-- Run this in your Supabase SQL Editor
-- ============================================

-- Create favorites table
CREATE TABLE IF NOT EXISTS public.favorites (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    prompt_id uuid NOT NULL REFERENCES public.prompts(id) ON DELETE CASCADE,
    name text, -- Optional custom name for the favorite
    created_at timestamptz DEFAULT now(),
    UNIQUE(org_id, prompt_id) -- Prevent duplicate favorites
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS favorites_org_id_idx ON public.favorites(org_id);
CREATE INDEX IF NOT EXISTS favorites_prompt_id_idx ON public.favorites(prompt_id);

-- Disable RLS (matching your current setup)
ALTER TABLE public.favorites DISABLE ROW LEVEL SECURITY;

-- ============================================
-- Verification queries (optional)
-- ============================================

-- Check that the table was created
SELECT 
    table_name, 
    table_type
FROM 
    information_schema.tables
WHERE 
    table_schema = 'public' 
    AND table_name = 'favorites';

-- Check indexes
SELECT 
    indexname, 
    indexdef
FROM 
    pg_indexes
WHERE 
    tablename = 'favorites';

