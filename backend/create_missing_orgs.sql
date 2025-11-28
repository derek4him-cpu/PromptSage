-- Create organizations for existing users who don't have one
-- Run this in Supabase SQL Editor

INSERT INTO organizations (name, owner_id, plan)
SELECT 
    COALESCE(u.raw_user_meta_data->>'full_name', u.email) || '''s Organization' as name,
    u.id as owner_id,
    'free' as plan
FROM auth.users u
LEFT JOIN organizations o ON o.owner_id = u.id
WHERE o.id IS NULL;

-- Show results
SELECT 
    u.email,
    o.name as organization_name,
    o.plan
FROM auth.users u
LEFT JOIN organizations o ON o.owner_id = u.id
ORDER BY u.created_at DESC;

