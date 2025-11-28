-- Add stripe_customer_id column to organizations table
-- Run this in Supabase SQL Editor

ALTER TABLE organizations 
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_organizations_stripe_customer_id 
ON organizations(stripe_customer_id);

