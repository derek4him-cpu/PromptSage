# PromptSage - API Testing Guide & Advanced Configuration

## 🧪 COMPLETE API TESTING GUIDE

### Testing Locally with curl

#### 1. Health Check
```bash
curl http://localhost:8000/health
# Response: {"status": "ok"}
```

#### 2. Get Available Plans
```bash
curl http://localhost:8000/api/subscriptions/plans
# Response: List of all plans with features
```

#### 3. Sign Up (Auth Flow)
```bash
curl -X POST http://localhost:8000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "testuser@example.com",
    "password": "SecurePass123!",
    "full_name": "Test User"
  }'

# Response:
# {
#   "access_token": "eyJhbGciOiJIUzI1...",
#   "user_id": "uuid-here",
#   "email": "testuser@example.com",
#   "org_id": "uuid-here"
# }
```

#### 4. Login
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@test.com",
    "password": "test1234"
  }'

# Save the access_token for the next requests
TOKEN="your_access_token_here"
```

#### 5. Get Current Organization
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/orgs/current

# Response:
# {
#   "id": "uuid",
#   "name": "Test Organization",
#   "owner_id": "uuid",
#   "plan": "pro",
#   "created_at": "2025-01-01T00:00:00Z"
# }
```

#### 6. Analyze a Prompt (Main Feature)
```bash
curl -X POST http://localhost:8000/api/prompts/analyze \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Write a Python function that calculates factorial. Make it efficient and well-documented with error handling for negative numbers and input validation."
  }'

# Response:
# {
#   "id": "uuid",
#   "content": "Write a Python function...",
#   "scores": {
#     "clarity": 8.5,
#     "objective": 9.0,
#     "specificity": 7.5,
#     "structure": 6.0,
#     "context": 4.0,
#     "constraints": 5.0,
#     "task_breakdown": 3.0,
#     "completeness": 7.0,
#     "tone": 8.0
#   },
#   "total_score": 6.8,
#   "suggestions": [
#     "Add specific output format requirements (e.g., 'return a tuple with result and execution time')",
#     "Define performance constraints (e.g., 'must handle numbers up to 1 million')",
#     "Break into steps: 1) validation 2) calculation 3) error handling"
#   ],
#   "created_at": "2025-01-01T10:30:00Z"
# }
```

#### 7. Get Prompt History
```bash
curl -H "Authorization: Bearer $TOKEN" \
  "http://localhost:8000/api/prompts/history?skip=0&limit=20"

# Response:
# {
#   "items": [
#     { "id": "uuid", "content": "...", "total_score": 6.8, ... },
#     ...
#   ],
#   "total": 1
# }
```

#### 8. Export Prompts as JSON
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/prompts/export/json > prompts.json
```

#### 9. Export Prompts as CSV
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/prompts/export/csv > prompts.csv
```

#### 10. Get Current Subscription
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/subscriptions/current

# Response:
# {
#   "plan": "pro",
#   "monthly_limit": 1000,
#   "current_usage": 5,
#   "price": 19.99,
#   "status": "active"
# }
```

#### 11. Get Team Members
```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8000/api/orgs/members

# Response:
# {
#   "members": [
#     {
#       "user_id": "uuid",
#       "email": "admin@test.com",
#       "role": "admin"
#     },
#     {
#       "user_id": "uuid",
#       "email": "member@test.com",
#       "role": "member"
#     }
#   ]
# }
```

#### 12. Add Team Member
```bash
curl -X POST http://localhost:8000/api/orgs/members \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newmember@example.com",
    "role": "member"
  }'

# Response: {"message": "Member added successfully"}
```

---

## 🔐 ADVANCED SECURITY CONFIGURATION

### Backend Rate Limiting Config

Add to `backend/middleware/rate_limit.py`:

```python
from fastapi import Request
from fastapi.responses import JSONResponse
from time import time
import asyncio

class RateLimiter:
    def __init__(self):
        self.requests = {}
    
    async def check_limit(self, user_id: str, plan: str) -> bool:
        """
        Check rate limit based on plan.
        Free: 5 requests/minute
        Pro: 30 requests/minute
        Enterprise: 100 requests/minute
        """
        limits = {
            "free": 5,
            "pro": 30,
            "enterprise": 100,
        }
        
        max_requests = limits.get(plan, 5)
        current_time = time()
        minute_ago = current_time - 60
        
        if user_id not in self.requests:
            self.requests[user_id] = []
        
        # Clean old requests
        self.requests[user_id] = [
            req_time for req_time in self.requests[user_id] 
            if req_time > minute_ago
        ]
        
        if len(self.requests[user_id]) >= max_requests:
            return False
        
        self.requests[user_id].append(current_time)
        return True

rate_limiter = RateLimiter()
```

Add to `backend/api/main.py`:

```python
from middleware.rate_limit import rate_limiter

@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    # Skip health checks and public endpoints
    if request.url.path in ["/health", "/api/auth/signup", "/"]:
        return await call_next(request)
    
    # Get token from header
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
    if token:
        # Verify token and get user plan
        try:
            user = supabase.auth.get_user(token)
            user_id = user.user.id
            
            # Get user's plan
            org_result = supabase.table("organizations").select("plan").eq("owner_id", user_id).execute()
            plan = org_result.data[0]["plan"] if org_result.data else "free"
            
            # Check rate limit
            if not await rate_limiter.check_limit(user_id, plan):
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded"}
                )
        except:
            pass
    
    return await call_next(request)
```

### CORS Security

Update `backend/config.py`:

```python
CORS_SETTINGS = {
    "allow_origins": [
        "http://localhost:3000",  # Local dev
        "https://promptsage.vercel.app",  # Production
        "https://www.promptsage.com",  # Custom domain
    ],
    "allow_credentials": True,
    "allow_methods": ["GET", "POST", "PUT", "DELETE"],
    "allow_headers": ["Content-Type", "Authorization"],
    "max_age": 600,  # 10 minutes
}
```

### Database Security

Add Row Level Security policies to `backend/database/migrations/security.sql`:

```sql
-- Super restrictive: Only app service can insert
CREATE POLICY "Service role can insert" ON public.prompts
  FOR INSERT
  WITH CHECK (auth.role() = 'service_role');

-- Users can only update their own prompts
CREATE POLICY "Users can update own prompts" ON public.prompts
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Prevent deletion except by admins
CREATE POLICY "Admins can delete any prompt" ON public.prompts
  FOR DELETE
  USING (
    auth.uid() IN (
      SELECT owner_id FROM public.organizations 
      WHERE id = org_id
    )
  );
```

---

## 📊 MONITORING & LOGGING

### Backend Logging Setup

Create `backend/utils/logger.py`:

```python
import logging
from logging.handlers import RotatingFileHandler
import os

def setup_logger(name: str) -> logging.Logger:
    """Setup logging with rotation"""
    
    logger = logging.getLogger(name)
    logger.setLevel(logging.DEBUG)
    
    # File handler with rotation
    if not os.path.exists("logs"):
        os.makedirs("logs")
    
    handler = RotatingFileHandler(
        "logs/app.log",
        maxBytes=10485760,  # 10MB
        backupCount=5
    )
    
    formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    
    return logger

# Usage in any module
logger = setup_logger(__name__)

# Log API requests
logger.info(f"User {user_id} analyzed prompt: {prompt_id}")
logger.warning(f"Rate limit exceeded for {user_id}")
logger.error(f"Stripe webhook failed: {error}")
```

### Monitoring Dashboard Commands

```bash
# Real-time backend logs
docker-compose logs -f backend

# Real-time frontend logs
docker-compose logs -f frontend

# Database connections
docker-compose exec postgres psql -U postgres -d promptsage -c "\du"

# Check database size
docker-compose exec postgres psql -U postgres -d promptsage -c "\l+"
```

---

## 🔧 ADVANCED CONFIGURATION

### Multiple Environment Setup

#### `.env.local` (Development)
```
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_ENVIRONMENT=development
DEBUG=true
```

#### `.env.staging` (Staging)
```
NEXT_PUBLIC_API_URL=https://api-staging.render.com
NEXT_PUBLIC_ENVIRONMENT=staging
DEBUG=false
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

#### `.env.production` (Production)
```
NEXT_PUBLIC_API_URL=https://api.promptsage.com
NEXT_PUBLIC_ENVIRONMENT=production
DEBUG=false
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
```

### Load environment in Next.js

```typescript
// frontend/lib/config.ts
export const config = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
  environment: (process.env.NEXT_PUBLIC_ENVIRONMENT || 'development') as 'development' | 'staging' | 'production',
  debug: process.env.DEBUG === 'true',
  stripe: {
    publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
  },
};
```

### Database Backup Strategy

```bash
# Backup Supabase database
pg_dump "postgresql://user:password@db.supabase.co:5432/postgres" > backup.sql

# Restore from backup
psql "postgresql://user:password@db.supabase.co:5432/postgres" < backup.sql

# Schedule daily backups (cron)
0 2 * * * pg_dump "postgresql://..." > /backups/promptsage_$(date +\%Y\%m\%d).sql
```

---

## 📈 SCALING RECOMMENDATIONS

### When Free Tier Limitations Hit

1. **Database**: Supabase free tier ~500MB
   - Monitor: `SELECT pg_size_pretty(pg_database_size(current_database()));`
   - Scale: Upgrade to Pro ($5/month) or use PostgreSQL managed service

2. **Storage**: Implement prompt archival
   ```sql
   -- Archive old prompts after 90 days
   DELETE FROM prompts WHERE created_at < CURRENT_DATE - INTERVAL '90 days';
   ```

3. **API Rate Limits**: Already implemented in middleware
   - Track usage: Check `/api/subscriptions/usage`
   - Alert customers before hitting limits

4. **Frontend**: Optimize bundle size
   ```bash
   npm install -g webpack-bundle-analyzer
   npm run build -- --analyze
   ```

### Production Performance Tuning

#### Database Indexes (Already Included)
```sql
-- Review existing indexes
SELECT * FROM pg_indexes WHERE schemaname = 'public';

-- Add custom indexes if needed
CREATE INDEX idx_prompts_org_user 
  ON prompts(org_id, user_id);
  
CREATE INDEX idx_usage_org_month 
  ON usage(org_id, month);
```

#### Cache Strategy
```python
# backend/services/cache.py
from functools import lru_cache
from datetime import datetime, timedelta

class CacheManager:
    def __init__(self):
        self.cache = {}
        self.ttl = {}
    
    def get(self, key: str):
        if key in self.cache:
            if datetime.now() < self.ttl.get(key, datetime.min):
                return self.cache[key]
            else:
                del self.cache[key]
        return None
    
    def set(self, key: str, value, ttl_seconds: int = 300):
        self.cache[key] = value
        self.ttl[key] = datetime.now() + timedelta(seconds=ttl_seconds)

cache = CacheManager()

# Usage
@router.get("/plans")
async def get_plans():
    cached = cache.get("plans")
    if cached:
        return cached
    
    plans = [...]  # Fetch from DB
    cache.set("plans", plans, ttl_seconds=3600)  # 1 hour
    return plans
```

---

## 🚨 ERROR HANDLING PATTERNS

### Frontend Error Boundary

```typescript
// frontend/components/ErrorBoundary.tsx
'use client';

import { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Error caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Alert variant="destructive">
          <AlertDescription>
            Something went wrong. Please try again.
          </AlertDescription>
        </Alert>
      );
    }

    return this.props.children;
  }
}
```

### Backend Error Responses

```python
# backend/utils/errors.py
from fastapi import HTTPException, status

class PromptSageException(HTTPException):
    def __init__(self, detail: str, status_code: int = 400):
        super().__init__(status_code=status_code, detail=detail)

class RateLimitExceeded(PromptSageException):
    def __init__(self):
        super().__init__(
            detail="Rate limit exceeded. Please try again later.",
            status_code=status.HTTP_429_TOO_MANY_REQUESTS
        )

class OrganizationNotFound(PromptSageException):
    def __init__(self):
        super().__init__(
            detail="Organization not found",
            status_code=status.HTTP_404_NOT_FOUND
        )

class InvalidPrompt(PromptSageException):
    def __init__(self, reason: str):
        super().__init__(
            detail=f"Invalid prompt: {reason}",
            status_code=status.HTTP_400_BAD_REQUEST
        )

# Usage
if len(prompt) < 10:
    raise InvalidPrompt("Prompt must be at least 10 characters")
```

---

## 🎓 SAMPLE TEST PROMPTS FOR TESTING

### Bad Prompt (Low Score)
```
write code
```
Score: ~2.1/10
Issues: Not clear, no objective, no specificity, no structure

### Average Prompt (Mid Score)
```
Write a Python script to process CSV files
```
Score: ~5.3/10
Issues: Missing details about processing, no constraints

### Good Prompt (High Score)
```
Write a Python function named 'process_csv' that:
1. Reads a CSV file with columns: name, age, email
2. Filters rows where age > 18
3. Returns a list of dictionaries
4. Handle missing values with 'N/A'
5. Log errors to console
```
Score: ~8.2/10
Strengths: Clear structure, specific requirements, task breakdown

### Excellent Prompt (Highest Score)
```
Write a Python function named 'process_csv' that:
1. Reads CSV files with columns: name, age, email
2. Filters rows where age > 18 AND email contains '@'
3. Returns a list of dictionaries sorted by name
4. Handle missing values with 'N/A' (not empty string)
5. Log errors to console with timestamps
6. Validate inputs: file must exist, must be UTF-8 encoded
7. Output format: [{"name": "...", "age": 25, "email": "..."}, ...]
8. Performance: must handle 1M+ rows efficiently
9. Use type hints: def process_csv(filepath: str) -> List[Dict[str, Any]]
10. Include docstring explaining all parameters and return type
```
Score: ~9.1/10
Strengths: All criteria covered, specific formats, clear expectations

---

## 🔍 DEBUGGING TIPS

### Frontend
```typescript
// Enable verbose logging
window.DEBUG = true;

// Check authentication state
const { data } = await supabase.auth.getSession();
console.log(data?.session?.access_token);

// Verify API communication
fetch('http://localhost:8000/health').then(r => r.json()).then(console.log);
```

### Backend
```python
# Add print debugging
import sys

def debug_print(msg):
    print(msg, file=sys.stderr)

# Check database connection
try:
    result = supabase.table("users").select("count(*)").execute()
    print(f"DB Connection OK: {result.data}")
except Exception as e:
    print(f"DB Connection Failed: {e}")

# Check Stripe connectivity
import stripe
stripe.api_key = os.getenv("STRIPE_SECRET_KEY")
try:
    customer = stripe.Customer.create(email="test@example.com")
    print(f"Stripe OK: {customer.id}")
except Exception as e:
    print(f"Stripe Failed: {e}")
```

---

**Ready for production! 🚀**

Questions? Check the documentation files in the docs/ folder.
