-- PromptSage Clean Migration Script
-- This will DROP all existing tables and recreate them fresh
-- WARNING: This will delete ALL data in these tables!

-- Step 1: Drop triggers first
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Step 2: Drop functions (this will cascade to any remaining triggers)
DROP FUNCTION IF EXISTS create_user_organization() CASCADE;
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;

-- Step 3: Drop all existing tables (cascade will remove all constraints, policies, triggers)
DROP TABLE IF EXISTS prompts CASCADE;
DROP TABLE IF EXISTS usage CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS org_members CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

-- Step 4: Create tables in correct order

-- Organizations table
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    owner_id UUID NOT NULL,
    plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Organization members table
CREATE TABLE org_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(org_id, user_id)
);

ALTER TABLE org_members ENABLE ROW LEVEL SECURITY;

-- Prompts table
CREATE TABLE prompts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    content TEXT NOT NULL,
    scores JSONB NOT NULL,
    total_score DECIMAL(5,2) NOT NULL,
    suggestions JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;

-- Create indexes
CREATE INDEX idx_prompts_org_id ON prompts(org_id);
CREATE INDEX idx_prompts_user_id ON prompts(user_id);
CREATE INDEX idx_prompts_created_at ON prompts(created_at DESC);

-- Usage tracking table
CREATE TABLE usage (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    prompt_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(org_id, month)
);

ALTER TABLE usage ENABLE ROW LEVEL SECURITY;

-- Subscriptions table
CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan TEXT NOT NULL DEFAULT 'free',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'past_due')),
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    current_period_end TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(org_id)
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

-- Step 5: Create RLS Policies

-- Organizations policies
CREATE POLICY "Users can view their own organizations"
    ON organizations FOR SELECT
    USING (owner_id = auth.uid() OR id IN (
        SELECT org_id FROM org_members WHERE user_id = auth.uid()
    ));

CREATE POLICY "Users can insert their own organizations"
    ON organizations FOR INSERT
    WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can update their organizations"
    ON organizations FOR UPDATE
    USING (owner_id = auth.uid());

-- Org members policies
CREATE POLICY "Users can view members of their organizations"
    ON org_members FOR SELECT
    USING (org_id IN (
        SELECT id FROM organizations WHERE owner_id = auth.uid()
    ) OR user_id = auth.uid());

CREATE POLICY "Owners can manage members"
    ON org_members FOR ALL
    USING (org_id IN (
        SELECT id FROM organizations WHERE owner_id = auth.uid()
    ));

-- Prompts policies
CREATE POLICY "Users can view prompts from their organizations"
    ON prompts FOR SELECT
    USING (org_id IN (
        SELECT id FROM organizations WHERE owner_id = auth.uid()
        UNION
        SELECT org_id FROM org_members WHERE user_id = auth.uid()
    ));

CREATE POLICY "Users can insert prompts to their organizations"
    ON prompts FOR INSERT
    WITH CHECK (org_id IN (
        SELECT id FROM organizations WHERE owner_id = auth.uid()
        UNION
        SELECT org_id FROM org_members WHERE user_id = auth.uid()
    ));

CREATE POLICY "Users can delete their own prompts"
    ON prompts FOR DELETE
    USING (user_id = auth.uid() OR org_id IN (
        SELECT id FROM organizations WHERE owner_id = auth.uid()
    ));

-- Usage policies
CREATE POLICY "Users can view usage of their organizations"
    ON usage FOR SELECT
    USING (org_id IN (
        SELECT id FROM organizations WHERE owner_id = auth.uid()
        UNION
        SELECT org_id FROM org_members WHERE user_id = auth.uid()
    ));

CREATE POLICY "System can manage usage"
    ON usage FOR ALL
    USING (true);

-- Subscriptions policies
CREATE POLICY "Users can view subscriptions of their organizations"
    ON subscriptions FOR SELECT
    USING (org_id IN (
        SELECT id FROM organizations WHERE owner_id = auth.uid()
        UNION
        SELECT org_id FROM org_members WHERE user_id = auth.uid()
    ));

CREATE POLICY "Owners can manage subscriptions"
    ON subscriptions FOR ALL
    USING (org_id IN (
        SELECT id FROM organizations WHERE owner_id = auth.uid()
    ));

-- Step 6: Create Functions

-- Function to update updated_at timestamp
CREATE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically create organization for new users
CREATE FUNCTION create_user_organization()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO organizations (name, owner_id, plan)
    VALUES (
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email) || '''s Organization',
        NEW.id,
        'free'
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 7: Create Triggers

-- Trigger to create organization on user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION create_user_organization();

-- Triggers for updated_at
CREATE TRIGGER update_organizations_updated_at
    BEFORE UPDATE ON organizations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_usage_updated_at
    BEFORE UPDATE ON usage
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at
    BEFORE UPDATE ON subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Done!
SELECT 'Database schema created successfully!' as message;
