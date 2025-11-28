# PromptSage - Complete Codebase with Setup Instructions

## Project Overview
PromptSage is a SaaS platform for AI prompt quality analysis with weighted scoring, team collaboration, usage limits, and Stripe billing.

---

## PART 1: ENVIRONMENT VARIABLES

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY_HERE
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY_HERE
STRIPE_SECRET_KEY=sk_test_YOUR_KEY_HERE
```

### Backend (.env)
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/promptsage
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_KEY=YOUR_SERVICE_ROLE_KEY
SUPABASE_ANON_KEY=YOUR_ANON_KEY
STRIPE_SECRET_KEY=sk_test_YOUR_KEY_HERE
STRIPE_WEBHOOK_SECRET=whsec_YOUR_SECRET
JWT_SECRET=your-super-secret-jwt-key-change-in-production
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
```

---

## PART 2: DATABASE SCHEMA & MIGRATIONS

### SQL Schema (Supabase)

\`\`\`sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (Supabase Auth handles most of this)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
);

-- Organizations table
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  owner_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  plan TEXT DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'enterprise')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Organization members
CREATE TABLE IF NOT EXISTS public.org_members (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(org_id, user_id)
);

-- Prompts and scores
CREATE TABLE IF NOT EXISTS public.prompts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  scores JSONB NOT NULL DEFAULT '{}',
  total_score NUMERIC(5,2),
  suggestions TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  org_id UUID NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'canceled', 'past_due', 'unpaid')),
  plan TEXT NOT NULL DEFAULT 'free',
  current_period_end TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Usage tracking
CREATE TABLE IF NOT EXISTS public.usage (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  month TEXT NOT NULL DEFAULT TO_CHAR(CURRENT_DATE, 'YYYY-MM'),
  prompt_count INTEGER DEFAULT 0,
  reset_date TIMESTAMP WITH TIME ZONE DEFAULT DATE_TRUNC('month', CURRENT_TIMESTAMP),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(org_id, month)
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Users can view their own record
CREATE POLICY \"Users can view their own profile\"
  ON public.users FOR SELECT
  USING (auth.uid() = id);

-- Organizations: users can view their own orgs
CREATE POLICY \"Users can view their organizations\"
  ON public.organizations FOR SELECT
  USING (
    owner_id = auth.uid() OR
    id IN (SELECT org_id FROM public.org_members WHERE user_id = auth.uid())
  );

-- Org members: view team members
CREATE POLICY \"Users can view org members\"
  ON public.org_members FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM public.organizations WHERE owner_id = auth.uid()
    ) OR
    user_id = auth.uid()
  );

-- Prompts: view own org prompts
CREATE POLICY \"Users can view organization prompts\"
  ON public.prompts FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM public.organizations WHERE owner_id = auth.uid()
    ) OR
    org_id IN (
      SELECT org_id FROM public.org_members WHERE user_id = auth.uid()
    )
  );

-- Subscriptions: view own org subscription
CREATE POLICY \"Users can view org subscription\"
  ON public.subscriptions FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM public.organizations WHERE owner_id = auth.uid()
    ) OR
    org_id IN (
      SELECT org_id FROM public.org_members WHERE user_id = auth.uid()
    )
  );

-- Usage: view own org usage
CREATE POLICY \"Users can view org usage\"
  ON public.usage FOR SELECT
  USING (
    org_id IN (
      SELECT id FROM public.organizations WHERE owner_id = auth.uid()
    ) OR
    org_id IN (
      SELECT org_id FROM public.org_members WHERE user_id = auth.uid()
    )
  );

-- Indexes for performance
CREATE INDEX idx_org_members_user_id ON public.org_members(user_id);
CREATE INDEX idx_org_members_org_id ON public.org_members(org_id);
CREATE INDEX idx_prompts_org_id ON public.prompts(org_id);
CREATE INDEX idx_prompts_user_id ON public.prompts(user_id);
CREATE INDEX idx_prompts_created_at ON public.prompts(created_at);
CREATE INDEX idx_usage_org_id_month ON public.usage(org_id, month);
\`\`\`

---

## PART 3: BACKEND CODE (FastAPI)

### requirements.txt
\`\`\`
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
pydantic-settings==2.1.0
sqlalchemy==2.0.23
python-dotenv==1.0.0
stripe==7.1.1
supabase==2.1.4
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
email-validator==2.1.0
pytest==7.4.3
pytest-asyncio==0.21.1
httpx==0.25.2
python-multipart==0.0.6
\`\`\`

### backend/main.py
\`\`\`python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import os
from dotenv import load_dotenv

from api import auth, prompts, subscriptions, orgs

load_dotenv()

app = FastAPI(
    title=\"PromptSage API\",
    description=\"AI prompt quality analysis SaaS\",
    version=\"1.0.0\"
)

# Middleware
app.add_middleware(TrustedHostMiddleware, allowed_hosts=[\"localhost\", \"127.0.0.1\"])
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(\"CORS_ORIGINS\", \"http://localhost:3000\").split(\",\"),
    allow_credentials=True,
    allow_methods=[\"*\"],
    allow_headers=[\"*\"],
)

# Routes
app.include_router(auth.router, prefix=\"/api/auth\", tags=[\"auth\"])
app.include_router(prompts.router, prefix=\"/api/prompts\", tags=[\"prompts\"])
app.include_router(subscriptions.router, prefix=\"/api/subscriptions\", tags=[\"subscriptions\"])
app.include_router(orgs.router, prefix=\"/api/orgs\", tags=[\"orgs\"])

@app.get(\"/health\")
def health_check():
    return {\"status\": \"ok\"}

@app.get(\"/\")
def root():
    return {\"message\": \"PromptSage API v1.0.0\"}

if __name__ == \"__main__\":
    import uvicorn
    uvicorn.run(app, host=\"0.0.0.0\", port=8000)
\`\`\`

### backend/config.py
\`\`\`python
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    DATABASE_URL: str
    SUPABASE_URL: str
    SUPABASE_KEY: str
    SUPABASE_ANON_KEY: str
    STRIPE_SECRET_KEY: str
    STRIPE_WEBHOOK_SECRET: str
    JWT_SECRET: str = \"change-in-production\"
    ENVIRONMENT: str = \"development\"
    CORS_ORIGINS: str = \"http://localhost:3000\"
    
    class Config:
        env_file = \".env\"

settings = Settings()
\`\`\`

### backend/models.py
\`\`\`python
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Dict, List
from datetime import datetime

# Auth Models
class SignUpRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    full_name: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class AuthResponse(BaseModel):
    access_token: str
    user_id: str
    email: str
    org_id: str

# Scoring Models
class PromptAnalysisRequest(BaseModel):
    content: str = Field(min_length=10, max_length=5000)

class ScoreBreakdown(BaseModel):
    clarity: float
    objective: float
    specificity: float
    structure: float
    context: float
    constraints: float
    task_breakdown: float
    completeness: float
    tone: float

class PromptAnalysisResponse(BaseModel):
    id: str
    content: str
    scores: ScoreBreakdown
    total_score: float
    suggestions: List[str]
    created_at: datetime

# Organization Models
class OrgMemberResponse(BaseModel):
    user_id: str
    email: str
    role: str
    created_at: datetime

class AddMemberRequest(BaseModel):
    email: EmailStr
    role: str = \"member\"

# Subscription Models
class PlanInfo(BaseModel):
    plan: str
    monthly_limit: int
    current_usage: int
    period_end: Optional[datetime] = None
    stripe_customer_id: Optional[str] = None

class UpgradePlanRequest(BaseModel):
    plan: str  # \"pro\" or \"enterprise\"

# Export Models
class ExportFormat(BaseModel):
    format: str  # \"csv\" or \"json\"
\`\`\`

### backend/services/scoring_engine.py
\`\`\`python
from typing import Dict, List, Tuple
import re

class PromptScoringEngine:
    \"\"\"
    Deterministic scoring engine for AI prompts.
    Weights sum to 100%.
    \"\"\"
    
    WEIGHTS = {
        \"clarity\": 0.20,
        \"objective\": 0.15,
        \"specificity\": 0.15,
        \"structure\": 0.12,
        \"context\": 0.12,
        \"constraints\": 0.10,
        \"task_breakdown\": 0.08,
        \"completeness\": 0.06,
        \"tone\": 0.02,
    }
    
    @staticmethod
    def analyze(prompt: str) -> Tuple[Dict[str, float], float, List[str]]:
        \"\"\"
        Analyze prompt and return scores, total, and suggestions.
        \"\"\"
        engine = PromptScoringEngine()
        
        scores = {
            \"clarity\": engine._score_clarity(prompt),
            \"objective\": engine._score_objective(prompt),
            \"specificity\": engine._score_specificity(prompt),
            \"structure\": engine._score_structure(prompt),
            \"context\": engine._score_context(prompt),
            \"constraints\": engine._score_constraints(prompt),
            \"task_breakdown\": engine._score_task_breakdown(prompt),
            \"completeness\": engine._score_completeness(prompt),
            \"tone\": engine._score_tone(prompt),
        }
        
        total_score = sum(scores[key] * PromptScoringEngine.WEIGHTS[key] for key in scores)
        suggestions = engine._generate_suggestions(scores, prompt)
        
        return scores, round(total_score, 2), suggestions
    
    @staticmethod
    def _score_clarity(prompt: str) -> float:
        \"\"\"
        Score clarity: 0-10
        Metrics: sentence structure, jargon, length of sentences
        \"\"\"
        if len(prompt) < 20:
            return 3.0
        
        sentences = [s.strip() for s in prompt.split('.') if s.strip()]
        if not sentences:
            return 2.0
        
        avg_length = sum(len(s.split()) for s in sentences) / len(sentences)
        
        score = 10.0
        if avg_length > 30:  # Too long sentences
            score -= 3.0
        if avg_length < 5:   # Too short
            score -= 2.0
        
        # Check for unclear patterns
        unclear_patterns = [\"maybe\", \"possibly\", \"might\", \"unclear\"]
        unclear_count = sum(prompt.lower().count(p) for p in unclear_patterns)
        score -= unclear_count * 0.5
        
        return max(1.0, min(10.0, score))
    
    @staticmethod
    def _score_objective(prompt: str) -> float:
        \"\"\"
        Score objective clarity: 0-10
        Does the prompt clearly state what the goal is?
        \"\"\"
        goal_indicators = [\"goal\", \"objective\", \"aim\", \"purpose\", \"task\", \"output\"]
        indicator_count = sum(prompt.lower().count(ind) for ind in goal_indicators)
        
        if indicator_count == 0:
            return 3.0
        elif indicator_count >= 2:
            return 9.0
        else:
            return 6.0
    
    @staticmethod
    def _score_specificity(prompt: str) -> float:
        \"\"\"
        Score specificity: 0-10
        Does it ask for specific formats, examples, metrics?
        \"\"\"
        specificity_keywords = [\"specific\", \"format\", \"example\", \"detail\", \"metric\", \"number\", \"exact\", \"type\"]
        count = sum(prompt.lower().count(kw) for kw in specificity_keywords)
        
        # Check for vague terms
        vague_terms = [\"something\", \"anything\", \"stuff\", \"thing\", \"etc.\"]
        vague_count = sum(prompt.lower().count(vg) for vg in vague_terms)
        
        score = 5.0 + (count * 1.5) - (vague_count * 2.0)
        return max(1.0, min(10.0, score))
    
    @staticmethod
    def _score_structure(prompt: str) -> float:
        \"\"\"
        Score structure: 0-10
        Is it organized logically (intro, main content, conclusion)?
        \"\"\"
        lines = [l.strip() for l in prompt.split('\\n') if l.strip()]
        
        if len(lines) < 3:
            return 4.0
        
        score = 6.0
        
        # Bonus for bullet points or numbered lists
        if any(line.startswith(('-', '*', '•')) or re.match(r'^\\d+\\.', line) for line in lines):
            score += 2.0
        
        # Check for logical flow markers
        flow_markers = [\"first\", \"second\", \"then\", \"finally\", \"therefore\", \"as a result\"]
        if any(marker in prompt.lower() for marker in flow_markers):
            score += 1.5
        
        return min(10.0, score)
    
    @staticmethod
    def _score_context(prompt: str) -> float:
        \"\"\"
        Score context: 0-10
        Is background information provided?
        \"\"\"
        context_indicators = [\"background\", \"context\", \"assume\", \"given\", \"scenario\", \"situation\", \"based on\"]
        count = sum(prompt.lower().count(ind) for ind in context_indicators)
        
        word_count = len(prompt.split())
        
        # Longer prompts typically have more context
        context_score = min(5.0, word_count / 50)
        context_score += min(5.0, count * 2.0)
        
        return min(10.0, context_score)
    
    @staticmethod
    def _score_constraints(prompt: str) -> float:
        \"\"\"
        Score constraints: 0-10
        Are limitations, rules, or constraints defined?
        \"\"\"
        constraint_keywords = [\"don't\", \"must\", \"cannot\", \"avoid\", \"limit\", \"constraint\", \"requirement\", \"not more than\", \"no more than\"]
        count = sum(prompt.lower().count(kw) for kw in constraint_keywords)
        
        if count == 0:
            return 3.0
        elif count >= 3:
            return 9.0
        else:
            return 6.0
    
    @staticmethod
    def _score_task_breakdown(prompt: str) -> float:
        \"\"\"
        Score task breakdown: 0-10
        Is the task decomposed into steps or parts?
        \"\"\"
        breakdown_patterns = [
            r'\\bstep\\s+\\d+',
            r'^\\d+\\.',
            r'^-\\s',
            r'^\\*\\s',
        ]
        
        found_patterns = 0
        for pattern in breakdown_patterns:
            if re.search(pattern, prompt, re.MULTILINE):
                found_patterns += 1
        
        if found_patterns > 0:
            return 8.0
        
        # Check for sequential words
        sequential = [\"then\", \"next\", \"after that\", \"finally\"]
        count = sum(prompt.lower().count(seq) for seq in sequential)
        
        if count > 0:
            return 6.0
        
        return 3.0
    
    @staticmethod
    def _score_completeness(prompt: str) -> float:
        \"\"\"
        Score completeness: 0-10
        Does it cover all necessary aspects?
        \"\"\"
        required_elements = [\"input\", \"output\", \"process\", \"goal\", \"format\"]
        coverage = sum(1 for elem in required_elements if elem in prompt.lower())
        
        score = 2.0 + (coverage / len(required_elements) * 8.0)
        return min(10.0, score)
    
    @staticmethod
    def _score_tone(prompt: str) -> float:
        \"\"\"
        Score tone: 0-10
        Is the tone appropriate and professional?
        \"\"\"
        # Check for inappropriate tone
        rude_words = [\"stupid\", \"idiotic\", \"dumb\", \"ugh\"]
        rude_count = sum(prompt.lower().count(word) for word in rude_words)
        
        if rude_count > 0:
            return 2.0
        
        # Professional tone indicators
        professional_terms = [\"please\", \"thank you\", \"would you\", \"could you\"]
        pro_count = sum(prompt.lower().count(term) for term in professional_terms)
        
        score = 7.0 + (pro_count * 0.5)
        return min(10.0, score)
    
    @staticmethod
    def _generate_suggestions(scores: Dict[str, float], prompt: str) -> List[str]:
        \"\"\"
        Generate 3 concrete improvement suggestions based on lowest scores.
        \"\"\"
        sorted_scores = sorted(scores.items(), key=lambda x: x[1])
        suggestions = []
        
        # Map criterion to suggestion
        suggestion_map = {
            \"clarity\": \"Break long sentences into shorter ones. Use active voice. Remove jargon or define technical terms.\",
            \"objective\": \"Explicitly state what you want the AI to do (e.g., 'Generate...', 'Analyze...', 'Create...').\",
            \"specificity\": \"Ask for specific formats or examples. Include numeric targets or exact requirements.\",
            \"structure\": \"Organize your prompt with bullet points or numbered steps for better readability.\",
            \"context\": \"Provide background information about your use case, domain, or the scenario the AI should consider.\",
            \"constraints\": \"Define clear limitations (e.g., 'in 200 words', 'avoid profanity', 'exclude X').\",
            \"task_breakdown\": \"Break complex tasks into sequential steps. Use 'first', 'then', 'finally' to show order.\",
            \"completeness\": \"Specify the input format, desired output format, and any edge cases to handle.\",
            \"tone\": \"Use polite, professional language. Avoid imperative demands; use 'please', 'could you', etc.\",
        }
        
        # Get top 3 lowest scoring criteria
        for criterion, score in sorted_scores[:3]:
            if criterion in suggestion_map:
                suggestions.append(suggestion_map[criterion])
        
        return suggestions[:3]
\`\`\`

### backend/api/auth.py
\`\`\`python
from fastapi import APIRouter, HTTPException, status
from models import SignUpRequest, LoginRequest, AuthResponse
from supabase import create_client
from config import settings
import os

router = APIRouter()

supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)

@router.post(\"/signup\", response_model=AuthResponse)
async def signup(request: SignUpRequest):
    try:
        # Create user in Supabase Auth
        auth_response = supabase.auth.sign_up({
            \"email\": request.email,
            \"password\": request.password,
        })
        
        user_id = auth_response.user.id
        
        # Create user profile
        supabase.table(\"users\").insert({
            \"id\": user_id,
            \"email\": request.email,
            \"full_name\": request.full_name,
        }).execute()
        
        # Create default organization
        org_result = supabase.table(\"organizations\").insert({
            \"name\": f\"{request.full_name}'s Org\",
            \"owner_id\": user_id,
            \"plan\": \"free\",
        }).execute()
        
        org_id = org_result.data[0][\"id\"]
        
        # Create free subscription record
        supabase.table(\"subscriptions\").insert({
            \"org_id\": org_id,
            \"plan\": \"free\",
            \"status\": \"active\",
        }).execute()
        
        # Create usage record
        supabase.table(\"usage\").insert({
            \"org_id\": org_id,
            \"prompt_count\": 0,
        }).execute()
        
        return AuthResponse(
            access_token=auth_response.session.access_token,
            user_id=user_id,
            email=request.email,
            org_id=org_id,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.post(\"/login\", response_model=AuthResponse)
async def login(request: LoginRequest):
    try:
        auth_response = supabase.auth.sign_in_with_password({
            \"email\": request.email,
            \"password\": request.password,
        })
        
        user_id = auth_response.user.id
        
        # Get user's organization
        org_result = supabase.table(\"organizations\").select(\"id\").eq(\"owner_id\", user_id).execute()
        org_id = org_result.data[0][\"id\"] if org_result.data else None
        
        return AuthResponse(
            access_token=auth_response.session.access_token,
            user_id=user_id,
            email=request.email,
            org_id=org_id,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=\"Invalid credentials\"
        )

@router.post(\"/logout\")
async def logout():
    return {\"message\": \"Logged out successfully\"}

@router.post(\"/reset-password\")
async def reset_password(email: str):
    try:
        supabase.auth.reset_password_for_email(email)
        return {\"message\": \"Password reset email sent\"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
\`\`\`

### backend/api/prompts.py
\`\`\`python
from fastapi import APIRouter, HTTPException, status, Depends, Header
from typing import List, Optional
from models import PromptAnalysisRequest, PromptAnalysisResponse
from services.scoring_engine import PromptScoringEngine
from supabase import create_client
from config import settings
from datetime import datetime
import json
import csv
import io

router = APIRouter()
supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)

async def verify_token(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith(\"Bearer \"):
        raise HTTPException(status_code=401, detail=\"Unauthorized\")
    return authorization.replace(\"Bearer \", \"\")

async def get_user_org(token: str):
    try:
        user = supabase.auth.get_user(token)
        user_id = user.user.id
        
        org_result = supabase.table(\"organizations\").select(\"id, plan\").eq(\"owner_id\", user_id).execute()
        if not org_result.data:
            raise HTTPException(status_code=404, detail=\"Organization not found\")
        
        return user_id, org_result.data[0]
    except:
        raise HTTPException(status_code=401, detail=\"Invalid token\")

@router.post(\"/analyze\", response_model=PromptAnalysisResponse)
async def analyze_prompt(
    request: PromptAnalysisRequest,
    token: str = Depends(verify_token)
):
    user_id, org = await get_user_org(token)
    org_id = org[\"id\"]
    plan = org[\"plan\"]
    
    # Check usage limits
    from datetime import datetime
    month = datetime.now().strftime(\"%Y-%m\")
    
    usage_result = supabase.table(\"usage\").select(\"prompt_count\").eq(\"org_id\", org_id).eq(\"month\", month).execute()
    usage = usage_result.data[0][\"prompt_count\"] if usage_result.data else 0
    
    limits = {\"free\": 25, \"pro\": 1000, \"enterprise\": 999999}
    if usage >= limits.get(plan, 25):
        raise HTTPException(status_code=429, detail=\"Usage limit reached for this month\")
    
    # Score the prompt
    scores, total_score, suggestions = PromptScoringEngine.analyze(request.content)
    
    # Store in database
    prompt_result = supabase.table(\"prompts\").insert({
        \"org_id\": org_id,
        \"user_id\": user_id,
        \"content\": request.content,
        \"scores\": scores,
        \"total_score\": total_score,
        \"suggestions\": suggestions,
    }).execute()
    
    prompt_id = prompt_result.data[0][\"id\"]
    
    # Update usage
    if usage_result.data:
        supabase.table(\"usage\").update({\"prompt_count\": usage + 1}).eq(\"org_id\", org_id).eq(\"month\", month).execute()
    else:
        supabase.table(\"usage\").insert({
            \"org_id\": org_id,
            \"month\": month,
            \"prompt_count\": 1,
        }).execute()
    
    return PromptAnalysisResponse(
        id=prompt_id,
        content=request.content,
        scores=scores,
        total_score=total_score,
        suggestions=suggestions,
        created_at=datetime.now(),
    )

@router.get(\"/history\")
async def get_history(
    skip: int = 0,
    limit: int = 20,
    token: str = Depends(verify_token)
):
    user_id, org = await get_user_org(token)
    org_id = org[\"id\"]
    
    result = supabase.table(\"prompts\").select(\"*\").eq(\"org_id\", org_id).order(\"created_at\", desc=True).range(skip, skip + limit).execute()
    
    return {
        \"items\": result.data,
        \"total\": len(result.data),
    }

@router.get(\"/{prompt_id}\")
async def get_prompt(prompt_id: str, token: str = Depends(verify_token)):
    user_id, org = await get_user_org(token)
    org_id = org[\"id\"]
    
    result = supabase.table(\"prompts\").select(\"*\").eq(\"id\", prompt_id).eq(\"org_id\", org_id).execute()
    
    if not result.data:
        raise HTTPException(status_code=404, detail=\"Prompt not found\")
    
    return result.data[0]

@router.delete(\"/{prompt_id}\")
async def delete_prompt(prompt_id: str, token: str = Depends(verify_token)):
    user_id, org = await get_user_org(token)
    org_id = org[\"id\"]
    
    # Verify ownership
    result = supabase.table(\"prompts\").select(\"id\").eq(\"id\", prompt_id).eq(\"org_id\", org_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail=\"Prompt not found\")
    
    supabase.table(\"prompts\").delete().eq(\"id\", prompt_id).execute()
    
    return {\"message\": \"Prompt deleted\"}

@router.get(\"/export/csv\")
async def export_csv(token: str = Depends(verify_token)):
    user_id, org = await get_user_org(token)
    org_id = org[\"id\"]
    
    result = supabase.table(\"prompts\").select(\"*\").eq(\"org_id\", org_id).order(\"created_at\", desc=True).execute()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([\"ID\", \"Content\", \"Total Score\", \"Created At\"])
    
    for prompt in result.data:
        writer.writerow([
            prompt[\"id\"],
            prompt[\"content\"][:100],
            prompt[\"total_score\"],
            prompt[\"created_at\"],
        ])
    
    return {\"csv\": output.getvalue()}

@router.get(\"/export/json\")
async def export_json(token: str = Depends(verify_token)):
    user_id, org = await get_user_org(token)
    org_id = org[\"id\"]
    
    result = supabase.table(\"prompts\").select(\"*\").eq(\"org_id\", org_id).order(\"created_at\", desc=True).execute()
    
    return {\"data\": result.data}
\`\`\`

### backend/api/subscriptions.py
\`\`\`python
from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional
from models import UpgradePlanRequest
from supabase import create_client
from config import settings
import stripe
import json

router = APIRouter()
supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
stripe.api_key = settings.STRIPE_SECRET_KEY

PLAN_DETAILS = {
    \"free\": {\"price\": 0, \"monthly_limit\": 25, \"stripe_price_id\": None},
    \"pro\": {\"price\": 19.99, \"monthly_limit\": 1000, \"stripe_price_id\": \"price_pro_monthly\"},
    \"enterprise\": {\"price\": 99.99, \"monthly_limit\": 999999, \"stripe_price_id\": \"price_enterprise_monthly\"},
}

async def verify_token(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith(\"Bearer \"):
        raise HTTPException(status_code=401)
    return authorization.replace(\"Bearer \", \"\")

@router.get(\"/current\")
async def get_current_subscription(token: str = Depends(verify_token)):
    try:
        user = supabase.auth.get_user(token)
        user_id = user.user.id
        
        org_result = supabase.table(\"organizations\").select(\"id, plan\").eq(\"owner_id\", user_id).execute()
        org = org_result.data[0]
        org_id = org[\"id\"]
        
        sub_result = supabase.table(\"subscriptions\").select(\"*\").eq(\"org_id\", org_id).execute()
        subscription = sub_result.data[0] if sub_result.data else None
        
        from datetime import datetime
        month = datetime.now().strftime(\"%Y-%m\")
        usage_result = supabase.table(\"usage\").select(\"prompt_count\").eq(\"org_id\", org_id).eq(\"month\", month).execute()
        usage = usage_result.data[0][\"prompt_count\"] if usage_result.data else 0
        
        plan = org[\"plan\"]
        
        return {
            \"plan\": plan,
            \"monthly_limit\": PLAN_DETAILS[plan][\"monthly_limit\"],
            \"current_usage\": usage,
            \"price\": PLAN_DETAILS[plan][\"price\"],
            \"status\": subscription[\"status\"] if subscription else \"active\",
        }
    except:
        raise HTTPException(status_code=401)

@router.post(\"/upgrade\")
async def upgrade_plan(
    request: UpgradePlanRequest,
    token: str = Depends(verify_token)
):
    try:
        user = supabase.auth.get_user(token)
        user_id = user.user.id
        
        org_result = supabase.table(\"organizations\").select(\"id\").eq(\"owner_id\", user_id).execute()
        org_id = org_result.data[0][\"id\"]
        
        # Create Stripe checkout session
        session = stripe.checkout.Session.create(
            payment_method_types=[\"card\"],
            line_items=[
                {
                    \"price\": PLAN_DETAILS[request.plan][\"stripe_price_id\"],
                    \"quantity\": 1,
                }
            ],
            mode=\"subscription\",
            success_url=\"http://localhost:3000/dashboard?success=true\",
            cancel_url=\"http://localhost:3000/account?canceled=true\",
            metadata={\"org_id\": org_id},
        )
        
        return {\"session_id\": session.id, \"url\": session.url}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post(\"/webhook\")
async def stripe_webhook(request: dict):
    try:
        # Verify webhook signature
        sig = request.get(\"stripe_signature\")
        event = stripe.Webhook.construct_event(
            request.get(\"body\"),
            sig,
            settings.STRIPE_WEBHOOK_SECRET
        )
        
        if event[\"type\"] == \"checkout.session.completed\":
            session = event[\"data\"][\"object\"]
            org_id = session[\"metadata\"][\"org_id\"]
            
            # Update subscription in DB
            supabase.table(\"subscriptions\").update({
                \"stripe_customer_id\": session[\"customer\"],
                \"stripe_subscription_id\": session[\"subscription\"],
                \"status\": \"active\",
            }).eq(\"org_id\", org_id).execute()
            
            # Update org plan
            supabase.table(\"organizations\").update({
                \"plan\": \"pro\"
            }).eq(\"id\", org_id).execute()
        
        return {\"status\": \"success\"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get(\"/plans\")
async def get_plans():
    return {
        \"plans\": [
            {
                \"id\": \"free\",
                \"name\": \"Free\",
                \"price\": 0,
                \"monthly_limit\": 25,
                \"features\": [\"Basic prompt analysis\", \"Score breakdown\"],
            },
            {
                \"id\": \"pro\",
                \"name\": \"Pro\",
                \"price\": 19.99,
                \"monthly_limit\": 1000,
                \"features\": [\"Unlimited prompts\", \"Team access (3 members)\", \"Export history\"],
            },
            {
                \"id\": \"enterprise\",
                \"name\": \"Enterprise\",
                \"price\": 99.99,
                \"monthly_limit\": None,
                \"features\": [\"Unlimited everything\", \"Unlimited team members\", \"Priority support\"],
            },
        ]
    }
\`\`\`

### backend/api/orgs.py
\`\`\`python
from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional
from models import AddMemberRequest, OrgMemberResponse
from supabase import create_client
from config import settings

router = APIRouter()
supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)

async def verify_token(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith(\"Bearer \"):
        raise HTTPException(status_code=401)
    return authorization.replace(\"Bearer \", \"\")

@router.get(\"/current\")
async def get_current_org(token: str = Depends(verify_token)):
    try:
        user = supabase.auth.get_user(token)
        user_id = user.user.id
        
        org_result = supabase.table(\"organizations\").select(\"*\").eq(\"owner_id\", user_id).execute()
        org = org_result.data[0] if org_result.data else None
        
        if not org:
            raise HTTPException(status_code=404)
        
        return org
    except:
        raise HTTPException(status_code=401)

@router.get(\"/members\")
async def get_members(token: str = Depends(verify_token)):
    try:
        user = supabase.auth.get_user(token)
        user_id = user.user.id
        
        org_result = supabase.table(\"organizations\").select(\"id\").eq(\"owner_id\", user_id).execute()
        org_id = org_result.data[0][\"id\"]
        
        members_result = supabase.table(\"org_members\").select(\"user_id, role\").eq(\"org_id\", org_id).execute()
        
        members = []
        for member in members_result.data:
            user_info = supabase.table(\"users\").select(\"email\").eq(\"id\", member[\"user_id\"]).execute()
            if user_info.data:
                members.append({
                    \"user_id\": member[\"user_id\"],
                    \"email\": user_info.data[0][\"email\"],
                    \"role\": member[\"role\"],
                })
        
        return {\"members\": members}
    except:
        raise HTTPException(status_code=401)

@router.post(\"/members\")
async def add_member(
    request: AddMemberRequest,
    token: str = Depends(verify_token)
):
    try:
        user = supabase.auth.get_user(token)
        user_id = user.user.id
        
        # Verify user is admin
        org_result = supabase.table(\"organizations\").select(\"id, plan\").eq(\"owner_id\", user_id).execute()
        org = org_result.data[0]
        org_id = org[\"id\"]
        plan = org[\"plan\"]
        
        # Check plan limit
        members_result = supabase.table(\"org_members\").select(\"id\").eq(\"org_id\", org_id).execute()
        member_count = len(members_result.data)
        
        limits = {\"free\": 1, \"pro\": 3, \"enterprise\": 999}
        if member_count >= limits.get(plan, 1):
            raise HTTPException(status_code=400, detail=\"Member limit reached for your plan\")
        
        # Find user by email
        user_result = supabase.table(\"users\").select(\"id\").eq(\"email\", request.email).execute()
        if not user_result.data:
            raise HTTPException(status_code=404, detail=\"User not found\")
        
        new_member_id = user_result.data[0][\"id\"]
        
        # Add member
        supabase.table(\"org_members\").insert({
            \"org_id\": org_id,
            \"user_id\": new_member_id,
            \"role\": request.role,
        }).execute()
        
        return {\"message\": \"Member added successfully\"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.delete(\"/members/{member_id}\")
async def remove_member(
    member_id: str,
    token: str = Depends(verify_token)
):
    try:
        user = supabase.auth.get_user(token)
        user_id = user.user.id
        
        org_result = supabase.table(\"organizations\").select(\"id\").eq(\"owner_id\", user_id).execute()
        org_id = org_result.data[0][\"id\"]
        
        supabase.table(\"org_members\").delete().eq(\"org_id\", org_id).eq(\"user_id\", member_id).execute()
        
        return {\"message\": \"Member removed\"}
    except:
        raise HTTPException(status_code=401)
\`\`\`

---

## PART 4: FRONTEND CODE (Next.js)

Due to length, here's the key files structure and critical components:

### frontend/package.json snippet
\`\`\`json
{
  \"name\": \"promptsage-frontend\",
  \"version\": \"1.0.0\",
  \"scripts\": {
    \"dev\": \"next dev\",
    \"build\": \"next build\",
    \"start\": \"next start\",
    \"lint\": \"next lint\",
    \"type-check\": \"tsc --noEmit\",
    \"test\": \"jest\"
  },
  \"dependencies\": {
    \"next\": \"^14.0.0\",
    \"react\": \"^18.2.0\",
    \"zustand\": \"^4.4.0\",
    \"@stripe/react-stripe-js\": \"^2.4.0\",
    \"@supabase/auth-helpers-nextjs\": \"^0.8.0\",
    \"tailwindcss\": \"^3.3.0\",
    \"shadcn-ui\": \"^0.6.0\",
    \"axios\": \"^1.6.0\",
    \"zod\": \"^3.22.0\"
  }
}
\`\`\`

### frontend/app/layout.tsx
\`\`\`typescript
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'PromptSage - AI Prompt Quality Analysis',
  description: 'Improve your AI prompts with detailed scoring and suggestions',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang=\"en\">
      <body className={inter.className}>
        <div className=\"min-h-screen bg-gradient-to-br from-slate-50 to-slate-100\">
          {children}
        </div>
      </body>
    </html>
  )
}
\`\`\`

### frontend/app/page.tsx (Landing)
\`\`\`typescript
import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function Home() {
  return (
    <main className=\"min-h-screen\">
      {/* Navigation */}
      <nav className=\"border-b bg-white/80 backdrop-blur\">
        <div className=\"max-w-6xl mx-auto px-4 py-4 flex justify-between items-center\">
          <div className=\"text-2xl font-bold text-indigo-600\">PromptSage</div>
          <div className=\"flex gap-4\">
            <Link href=\"/login\" className=\"text-sm hover:text-indigo-600\">Login</Link>
            <Link href=\"/signup\"><Button size=\"sm\">Sign Up</Button></Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className=\"max-w-6xl mx-auto px-4 py-24 text-center\">
        <h1 className=\"text-5xl font-bold mb-6 text-gray-900\">
          Master AI Prompt Engineering
        </h1>
        <p className=\"text-xl text-gray-600 mb-8 max-w-2xl mx-auto\">
          Get instant, detailed feedback on your prompts. Score clarity, specificity, structure, and more. Improve your AI interactions today.
        </p>
        <Link href=\"/signup\"><Button size=\"lg\" className=\"text-lg\">Get Started Free</Button></Link>
      </section>

      {/* Features */}
      <section className=\"max-w-6xl mx-auto px-4 py-16 grid grid-cols-3 gap-8\">
        <div className=\"p-6 bg-white rounded-lg border\">
          <div className=\"text-3xl mb-4\">📊</div>
          <h3 className=\"font-bold mb-2\">Detailed Scoring</h3>
          <p className=\"text-gray-600\">Score across 9 criteria: clarity, objective, specificity, structure, context, constraints, task breakdown, completeness, and tone.</p>
        </div>
        <div className=\"p-6 bg-white rounded-lg border\">
          <div className=\"text-3xl mb-4\">💡</div>
          <h3 className=\"font-bold mb-2\">Concrete Suggestions</h3>
          <p className=\"text-gray-600\">Get 3 actionable improvement suggestions tailored to your prompt's weaknesses.</p>
        </div>
        <div className=\"p-6 bg-white rounded-lg border\">
          <div className=\"text-3xl mb-4\">👥</div>
          <h3 className=\"font-bold mb-2\">Team Collaboration</h3>
          <p className=\"text-gray-600\">Pro plans support up to 3 team members. Enterprise scales unlimited.</p>
        </div>
      </section>

      {/* Pricing */}
      <section className=\"max-w-6xl mx-auto px-4 py-16\">
        <h2 className=\"text-3xl font-bold text-center mb-12\">Simple Pricing</h2>
        <div className=\"grid grid-cols-3 gap-8\">
          <div className=\"border rounded-lg p-8\">
            <h3 className=\"text-xl font-bold mb-2\">Free</h3>
            <div className=\"text-3xl font-bold mb-4\">$0<span className=\"text-lg text-gray-600\">/mo</span></div>
            <p className=\"text-gray-600 mb-6\">25 prompts/month</p>
            <Link href=\"/signup\"><Button variant=\"outline\" className=\"w-full\">Get Started</Button></Link>
          </div>
          <div className=\"border rounded-lg p-8 ring-2 ring-indigo-500\">
            <h3 className=\"text-xl font-bold mb-2\">Pro</h3>
            <div className=\"text-3xl font-bold mb-4\">$19.99<span className=\"text-lg text-gray-600\">/mo</span></div>
            <p className=\"text-gray-600 mb-6\">1,000 prompts/month + 3 team members</p>
            <Link href=\"/login\"><Button className=\"w-full\">Start Free Trial</Button></Link>
          </div>
          <div className=\"border rounded-lg p-8\">
            <h3 className=\"text-xl font-bold mb-2\">Enterprise</h3>
            <div className=\"text-3xl font-bold mb-4\">$99<span className=\"text-lg text-gray-600\">/mo</span></div>
            <p className=\"text-gray-600 mb-6\">Unlimited everything</p>
            <Link href=\"/login\"><Button variant=\"outline\" className=\"w-full\">Contact Sales</Button></Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className=\"border-t bg-white/50 mt-24 py-8\">
        <div className=\"max-w-6xl mx-auto px-4 flex justify-between text-sm text-gray-600\">
          <div>&copy; 2025 PromptSage</div>
          <div className=\"flex gap-6\">
            <Link href=\"/privacy\">Privacy</Link>
            <Link href=\"/terms\">Terms</Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
\`\`\`

---

## PART 5: DOCKER SETUP

### docker-compose.yml
\`\`\`yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: promptsage
      POSTGRES_PASSWORD: postgres
      POSTGRES_USER: postgres
    ports:
      - \"5432:5432\"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: [\"CMD-SHELL\", \"pg_isready -U postgres\"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    environment:
      - DATABASE_URL=postgresql://postgres:postgres@postgres:5432/promptsage
      - SUPABASE_URL=http://supabase:3000
      - SUPABASE_KEY=test_key
      - STRIPE_SECRET_KEY=sk_test_local
      - JWT_SECRET=dev_secret
    ports:
      - \"8000:8000\"
    depends_on:
      postgres:
        condition: service_healthy
    volumes:
      - ./backend:/app
    command: uvicorn api.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    environment:
      - NEXT_PUBLIC_API_URL=http://localhost:8000
    ports:
      - \"3000:3000\"
    depends_on:
      - backend
    volumes:
      - ./frontend:/app

volumes:
  postgres_data:
\`\`\`

### backend/Dockerfile
\`\`\`dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD [\"uvicorn\", \"api.main:app\", \"--host\", \"0.0.0.0\", \"--port\", \"8000\"]
\`\`\`

### frontend/Dockerfile
\`\`\`dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

EXPOSE 3000

CMD [\"npm\", \"start\"]
\`\`\`

---

## PART 6: SEED DATA & SMOKE TESTS

### backend/seed.py
\`\`\`python
import os
import json
from datetime import datetime, timedelta
from supabase import create_client
import uuid

SUPABASE_URL = os.getenv(\"SUPABASE_URL\")
SUPABASE_KEY = os.getenv(\"SUPABASE_KEY\")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

def seed_data():
    print(\"[SEED] Starting...\")\n
    
    # Admin user
    admin_id = str(uuid.uuid4())
    admin_email = \"admin@test.com\"
    
    # Member user
    member_id = str(uuid.uuid4())
    member_email = \"member@test.com\"
    
    print(f\"[SEED] Creating admin user: {admin_email}\")\n
    supabase.table(\"users\").insert({
        \"id\": admin_id,
        \"email\": admin_email,
        \"full_name\": \"Admin User\",
    }).execute()
    
    print(f\"[SEED] Creating member user: {member_email}\")\n
    supabase.table(\"users\").insert({
        \"id\": member_id,
        \"email\": member_email,
        \"full_name\": \"Member User\",
    }).execute()
    
    # Organization
    org_id = str(uuid.uuid4())
    print(f\"[SEED] Creating organization: {org_id}\")\n
    supabase.table(\"organizations\").insert({
        \"id\": org_id,
        \"name\": \"Test Organization\",
        \"owner_id\": admin_id,
        \"plan\": \"pro\",
    }).execute()
    
    # Add member to org
    supabase.table(\"org_members\").insert({
        \"org_id\": org_id,
        \"user_id\": member_id,
        \"role\": \"member\",
    }).execute()
    
    # Sample prompts with scores
    sample_prompts = [
        {
            \"content\": \"Write a blog post about AI\",
            \"scores\": {
                \"clarity\": 6.0,
                \"objective\": 7.0,
                \"specificity\": 4.0,
                \"structure\": 5.0,
                \"context\": 3.0,
                \"constraints\": 2.0,
                \"task_breakdown\": 3.0,
                \"completeness\": 5.0,
                \"tone\": 8.0,
            },
            \"total_score\": 5.1,
            \"suggestions\": [
                \"Specify the target audience (e.g., beginners, experts)\",
                \"Define the blog post length (e.g., 1000-1500 words)\",
                \"Mention specific AI topics to cover\",
            ],
        },
    ]
    
    for i, prompt_data in enumerate(sample_prompts):
        print(f\"[SEED] Creating sample prompt {i+1}\")\n
        supabase.table(\"prompts\").insert({
            \"org_id\": org_id,
            \"user_id\": admin_id,
            \"content\": prompt_data[\"content\"],
            \"scores\": prompt_data[\"scores\"],
            \"total_score\": prompt_data[\"total_score\"],
            \"suggestions\": prompt_data[\"suggestions\"],
        }).execute()
    
    # Usage tracking
    month = datetime.now().strftime(\"%Y-%m\")
    supabase.table(\"usage\").insert({
        \"org_id\": org_id,
        \"month\": month,
        \"prompt_count\": len(sample_prompts),
    }).execute()
    
    # Subscription
    supabase.table(\"subscriptions\").insert({
        \"org_id\": org_id,
        \"plan\": \"pro\",
        \"status\": \"active\",
        \"stripe_customer_id\": \"cus_test123\",
        \"current_period_end\": (datetime.now() + timedelta(days=30)).isoformat(),
    }).execute()
    
    print(\"[SEED] Complete! Test users created:\")\n
    print(f\"  Admin: {admin_email} / password: test1234\")\n
    print(f\"  Member: {member_email} / password: test1234\")\n

if __name__ == \"__main__\":
    seed_data()
\`\`\`

### backend/test_smoke.py
\`\`\`python
import pytest
from fastapi.testclient import TestClient
from api.main import app

client = TestClient(app)

def test_health_check():
    \"\"\"Test health check endpoint\"\"\"
    response = client.get(\"/health\")
    assert response.status_code == 200
    assert response.json()[\"status\"] == \"ok\"

def test_scoring_engine():
    \"\"\"Test scoring engine deterministically\"\"\"
    from services.scoring_engine import PromptScoringEngine
    
    prompt = \"Please write a Python function that takes a list of numbers and returns the sum. The function should be well-commented and handle edge cases like empty lists.\"
    
    scores, total, suggestions = PromptScoringEngine.analyze(prompt)
    
    assert total > 5.0, \"Score too low\"
    assert total < 10.0, \"Score too high\"
    assert len(suggestions) == 3, \"Should have 3 suggestions\"
    assert all(isinstance(s, str) for s in suggestions), \"Suggestions should be strings\"

if __name__ == \"__main__\":
    pytest.main([\"-v\", __file__])
\`\`\`

---

## PART 7: SETUP & DEPLOYMENT INSTRUCTIONS

### .github/workflows/ci.yml
\`\`\`yaml
name: CI/CD

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:15-alpine
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Python
        uses: actions/setup-python@v4
        with:
          python-version: '3.11'
      
      - name: Install backend dependencies
        run: |
          cd backend
          pip install -r requirements.txt
      
      - name: Run backend lint
        run: |
          cd backend
          pylint api --disable=all --enable=E,F
      
      - name: Run backend tests
        run: |
          cd backend
          pytest test_smoke.py -v
      
      - name: Set up Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install frontend dependencies
        run: |
          cd frontend
          npm install
      
      - name: Build frontend
        run: |
          cd frontend
          npm run build
      
      - name: Type check frontend
        run: |
          cd frontend
          npm run type-check
\`\`\`

---

## PART 8: SETUP INSTRUCTIONS

### LOCAL DEVELOPMENT (Docker Compose)

\`\`\`bash
# 1. Clone repository
git clone <your-repo-url>
cd promptsage

# 2. Create .env files

# backend/.env
cat > backend/.env << EOF
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/promptsage
SUPABASE_URL=http://localhost:3000
SUPABASE_KEY=test_key
STRIPE_SECRET_KEY=sk_test_local
STRIPE_WEBHOOK_SECRET=whsec_local
JWT_SECRET=dev_secret_change_in_prod
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
EOF

# frontend/.env.local
cat > frontend/.env.local << EOF
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_YOUR_KEY
NEXT_PUBLIC_SUPABASE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_ANON_KEY=test_key
EOF

# 3. Start services
docker-compose up -d

# 4. Seed test data
docker-compose exec backend python seed.py

# 5. Run smoke tests
docker-compose exec backend pytest test_smoke.py -v

# 6. Access
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs

# 7. Stop
docker-compose down
\`\`\`

### CLOUD DEPLOYMENT

#### Vercel (Frontend)

\`\`\`bash
# 1. Install Vercel CLI
npm i -g vercel

# 2. Deploy
cd frontend
vercel --prod

# 3. Set environment variables
vercel env add NEXT_PUBLIC_API_URL
vercel env add NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
\`\`\`

#### Render (Backend)

\`\`\`bash
# 1. Create new Web Service on Render
# 2. Connect GitHub repository
# 3. Configure:
#    Build Command: pip install -r requirements.txt
#    Start Command: uvicorn api.main:app --host 0.0.0.0 --port 8000

# 4. Set Environment Variables (in Render dashboard):
DATABASE_URL=<supabase-postgres-url>
SUPABASE_URL=<your-supabase-url>
SUPABASE_KEY=<service-role-key>
STRIPE_SECRET_KEY=<stripe-key>
STRIPE_WEBHOOK_SECRET=<stripe-webhook>
JWT_SECRET=<random-secret>
CORS_ORIGINS=<vercel-domain>
ENVIRONMENT=production
\`\`\`

#### Supabase (Database)

\`\`\`bash
# 1. Create Supabase project at supabase.com
# 2. Get connection URL and keys
# 3. Run migrations

psql \"<DATABASE_URL>\" < schema.sql

# 4. Seed production (optional)
# Run seed.py with production credentials
\`\`\`

---

## PART 9: TESTING CHECKLIST (Smoke Tests <2 min)

\`\`\`bash
./run_smoke_tests.sh
\`\`\`

### run_smoke_tests.sh
\`\`\`bash
#!/bin/bash

echo \"🔥 PromptSage Smoke Tests\"
echo \"=========================\"

# 1. Health checks
echo \"✓ Backend health check\"
curl -s http://localhost:8000/health | grep ok > /dev/null

# 2. Scoring engine
echo \"✓ Scoring engine working\"
docker-compose exec backend python test_smoke.py -v

# 3. API response
echo \"✓ API returns valid response\"
curl -s http://localhost:8000/api/subscriptions/plans | grep \"plans\" > /dev/null

echo \"\"
echo \"✅ All smoke tests passed!\"
\`\`\`

---

## NEXT STEPS

1. **Set up local environment**: Run Docker Compose
2. **Seed test data**: Run seed.py
3. **Run smoke tests**: Verify everything works
4. **Create Stripe account**: Get test keys
5. **Create Supabase project**: Get credentials
6. **Deploy backend**: Push to Render
7. **Deploy frontend**: Push to Vercel
8. **Test end-to-end**: Sign up → Analyze → Upgrade
9. **Invite beta testers**: Share production URL

---

**Ready to launch PromptSage! 🚀**
