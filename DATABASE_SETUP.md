# Database Setup Guide

## Problem
You're seeing this error:
```
❌ Token validation error: {'message': 'column organizations.plan does not exist', 'code': '42703'}
```

This means your Supabase database doesn't have the required tables and columns.

## Solution: Create Database Schema

### Step 1: Go to Supabase SQL Editor

1. Open your Supabase project at https://supabase.com/dashboard
2. Click on **SQL Editor** in the left sidebar (icon looks like `</>`)

### Step 2: Run the Schema File

1. Click **+ New query** button
2. Copy the entire contents of `backend/schema.sql`
3. Paste it into the SQL editor
4. Click **Run** (or press Ctrl+Enter)

You should see: ✅ **Success. No rows returned**

### Step 3: Verify Tables Were Created

1. Click on **Table Editor** in the left sidebar
2. You should now see these tables:
   - ✅ `organizations`
   - ✅ `org_members`
   - ✅ `prompts`
   - ✅ `usage`
   - ✅ `subscriptions`

### Step 4: Automatic Organization Creation

The schema includes a trigger that automatically creates an organization for each new user when they sign up. This means:

- When a user signs up through your app, an organization is automatically created
- The organization will be named `[User's Name]'s Organization`
- The plan will default to `free`

### Step 5: (Optional) Seed Test Data

If you want some test data, you can run:

```bash
cd backend
python seed.py
```

This will create:
- Test admin user: `admin@test.com` / password: `test1234`
- Test member user: `member@test.com` / password: `test1234`
- A test organization with sample prompts

**Note:** You'll need to create these users in Supabase Auth first, or the seed will fail.

## What the Schema Does

### Tables Created:

1. **organizations** - Stores organization info (name, plan, owner)
2. **org_members** - Links users to organizations with roles
3. **prompts** - Stores analyzed prompts with scores and suggestions
4. **usage** - Tracks monthly prompt usage per organization
5. **subscriptions** - Manages Stripe subscription info

### Security:

- Row Level Security (RLS) is enabled on all tables
- Users can only see data from their own organizations
- Owners have full control over their organization's data

### Automatic Features:

- New users automatically get an organization created
- `updated_at` timestamps are automatically maintained
- Cascading deletes (deleting an org deletes all related data)

## After Running the Schema

1. **Restart your backend server** (Ctrl+C and run `python main.py` again)
2. **Sign up a new user** in your app or log in with an existing one
3. **Try analyzing a prompt** - it should now work!

## Troubleshooting

### If you still see errors about missing columns:

1. Check that all tables were created in **Table Editor**
2. Look at the `organizations` table schema - it should have these columns:
   - `id` (uuid)
   - `name` (text)
   - `owner_id` (uuid)
   - `plan` (text)
   - `created_at` (timestamptz)
   - `updated_at` (timestamptz)

### If the trigger doesn't work:

You can manually create an organization for existing users:

```sql
INSERT INTO organizations (name, owner_id, plan)
VALUES ('My Organization', 'YOUR_USER_ID_HERE', 'free');
```

Replace `YOUR_USER_ID_HERE` with your actual Supabase user ID (found in Authentication > Users).

