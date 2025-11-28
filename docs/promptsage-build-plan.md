# PromptSage MVP - Complete Build Plan

## Phase 1: Foundation & Infrastructure (Days 1-2)

### 1.1 Repository Setup
- Initialize monorepo structure (frontend, backend, docs)
- Set up Git with .gitignore for secrets
- Create base README with project overview

### 1.2 Frontend Setup (Next.js)
- Create Next.js 14+ project with App Router
- Install dependencies: react, next, tailwind, shadcn/ui, zustand, @stripe/react-stripe-js
- Set up folder structure: /app, /components, /lib, /hooks, /types, /public
- Configure environment variables file template
- Set up Tailwind CSS with custom theme (Perplexity-inspired)

### 1.3 Backend Setup (FastAPI)
- Create FastAPI project with Python 3.11+
- Install dependencies: fastapi, uvicorn, pydantic, sqlalchemy, python-dotenv, stripe, supabase-py
- Set up folder structure: /api, /models, /database, /services, /utils, /tests
- Configure CORS for local and production
- Add logging and error handling middleware

### 1.4 Database Setup (Supabase)
- Create Supabase project
- Design and document schema (users, orgs, prompts, subscriptions, usage)
- Set up Row Level Security (RLS) policies
- Create seed script for test data

### 1.5 Authentication (Supabase Auth)
- Configure Supabase Auth settings
- Set up email confirmation template
- Configure password reset flow
- Test auth flows locally

---

## Phase 2: Database Layer (Days 2-3)

### 2.1 Schema Design
Tables:
- **users**: id, email, password (managed by Supabase), created_at, updated_at
- **organizations**: id, name, owner_id, plan (free/pro/enterprise), created_at
- **org_members**: id, org_id, user_id, role (admin/member), created_at
- **prompts**: id, user_id, org_id, content, scores (JSONB), suggestions, created_at
- **subscriptions**: id, org_id, plan, stripe_customer_id, stripe_subscription_id, status, current_period_end
- **usage**: id, org_id, month (YYYY-MM), prompt_count, reset_date

### 2.2 RLS Policies
- Users can only read their own organizations
- Members can read org prompts
- Admins can manage team members
- Public access to landing page only

### 2.3 Seed Data Script
- 1 admin user (admin@test.com)
- 1 member user (member@test.com)
- Both in same test org with Pro subscription
- 10 sample prompts with pre-computed scores
- 3 subscription records (Free, Pro, Enterprise)
- Usage tracking records

---

## Phase 3: Scoring Engine (Day 3)

### 3.1 Scoring Service (Backend)
- Modular scoring function for each criterion
- Weighted calculation engine
- Suggestion generation (3 concrete improvements)
- Unit tests for scoring logic
- Input validation (length, format checks)

### 3.2 Improvement Suggestions
- Rule-based suggestions per criterion
- Concrete, actionable feedback
- Ranked by impact

---

## Phase 4: Backend API (Days 4-5)

### 4.1 Authentication Endpoints
- POST /api/auth/signup
- POST /api/auth/login
- POST /api/auth/logout
- POST /api/auth/reset-password
- POST /api/auth/confirm-email

### 4.2 Organization Endpoints
- GET /api/orgs (current org)
- POST /api/orgs/members (add member)
- DELETE /api/orgs/members/:member_id
- GET /api/orgs/members (list team)

### 4.3 Prompt Scoring Endpoints
- POST /api/prompts/analyze (main scoring)
- GET /api/prompts/history (with pagination)
- GET /api/prompts/:id
- DELETE /api/prompts/:id
- GET /api/prompts/export/csv
- GET /api/prompts/export/json

### 4.4 Subscription Endpoints
- GET /api/subscriptions/current
- POST /api/subscriptions/checkout (Stripe)
- POST /api/subscriptions/webhook (Stripe events)
- GET /api/subscriptions/usage
- GET /api/subscriptions/plans

### 4.5 Rate Limiting
- Per-user rate limits based on plan
- Usage tracking and soft limits for enterprise
- Clear error responses when limits hit

### 4.6 Error Handling & Validation
- Input validation for all endpoints
- Consistent error response format
- Logging for debugging

---

## Phase 5: Frontend Pages & Components (Days 5-7)

### 5.1 Public Pages
- Landing page with value prop and pricing
- Pricing page with plan comparison
- Privacy policy
- Terms of service

### 5.2 Auth Pages
- Sign up (email confirmation flow)
- Login
- Password reset
- Email confirmation page

### 5.3 Authenticated Pages
- Dashboard (prompt history, usage meter, team info)
- Prompt Analysis page (submission form + real-time results)
- Account page (plan info, billing portal link, team management)
- Settings page (logout, export)

### 5.4 Components
- Score breakdown chart (simple bar chart)
- Usage meter
- Prompt history table (with pagination, sort, filter)
- Improvement suggestions display
- Form components (reusable with Shadcn)
- Navigation and layout

### 5.5 UX Features
- Mobile responsive design
- Loading states
- Error boundaries
- Toast notifications for feedback
- Upgrade flow (upsell to Pro/Enterprise)

---

## Phase 6: Integration & Testing (Days 7-8)

### 6.1 Frontend-Backend Integration
- API client setup (with error handling)
- Auth context setup (Zustand store)
- Session management
- Token refresh logic

### 6.2 Stripe Integration
- Checkout flow
- Webhook handler for subscription events
- Customer portal link
- Plan upgrade/downgrade

### 6.3 Testing
- Unit tests for scoring logic
- API endpoint tests
- Frontend component tests (React Testing Library)
- E2E tests for critical flows (Playwright or Cypress)
- Seed data smoke tests

### 6.4 Documentation
- API documentation (Swagger/OpenAPI)
- Setup instructions for all environments
- Deployment guide
- Testing guide
- Environment variable reference

---

## Phase 7: Deployment (Day 8)

### 7.1 Local Development Setup
- Docker Compose for full stack
- Local development instructions
- Database migration commands

### 7.2 Cloud Deployment
- Vercel for Next.js frontend
- Render for FastAPI backend
- Supabase hosted database
- Environment variables per service
- GitHub Actions CI/CD pipeline

### 7.3 Monitoring & Security
- HTTPS enforcement
- CORS security
- Environment secrets management
- Basic monitoring setup

---

## Dependencies Overview

### Frontend (Next.js)
- next@14
- react@18
- tailwindcss
- shadcn/ui
- zustand (state management)
- @stripe/react-stripe-js
- axios (API client)
- zod (validation)
- date-fns (date formatting)

### Backend (FastAPI)
- fastapi
- uvicorn
- sqlalchemy (ORM)
- pydantic
- python-dotenv
- stripe
- supabase-py
- pytest (testing)
- python-jose (JWT handling)
- passlib (password hashing)

### DevOps
- Docker & Docker Compose
- GitHub Actions
- Vercel CLI
- Render CLI

---

## Success Metrics

After completion, you should be able to:
1. Run `docker-compose up` and have full stack running locally
2. Sign up, confirm email, log in
3. Submit a prompt, get instant scores and suggestions
4. See usage meter with plan limits
5. View prompt history with export options
6. Add team members (Pro plan)
7. Upgrade plans with Stripe
8. Run smoke tests in <2 minutes
9. Deploy to production with one command (per service)

---

## File Structure Preview

```
promptsage/
├── frontend/              # Next.js
│   ├── app/
│   ├── components/
│   ├── lib/
│   ├── types/
│   ├── public/
│   └── package.json
├── backend/               # FastAPI
│   ├── api/
│   ├── models/
│   ├── database/
│   ├── services/
│   ├── utils/
│   ├── tests/
│   └── requirements.txt
├── docs/
│   ├── API.md
│   ├── SETUP.md
│   ├── DEPLOYMENT.md
│   └── SCHEMA.md
├── docker-compose.yml
├── .github/workflows/     # CI/CD
└── README.md
```

---

## Timeline

- **Days 1-2**: Foundation & infrastructure
- **Days 2-3**: Database layer & auth
- **Day 3**: Scoring engine
- **Days 4-5**: Backend API
- **Days 5-7**: Frontend pages & components
- **Days 7-8**: Integration & testing
- **Day 8**: Deployment

Total: ~1 week for MVP

---

## Next Steps

1. Confirm this plan aligns with your vision
2. Generate complete codebase
3. Set up local environment with Docker Compose
4. Run tests to verify everything works
5. Deploy to cloud services
6. Invite beta testers
