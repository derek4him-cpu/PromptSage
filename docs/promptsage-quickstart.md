# PromptSage MVP - Quick Start & File Structure

## 📋 Complete File Structure

```
promptsage/
├── frontend/                          # Next.js 14 App
│   ├── app/
│   │   ├── layout.tsx                # Root layout with providers
│   │   ├── page.tsx                  # Landing page
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   ├── reset-password/page.tsx
│   │   │   └── confirm-email/page.tsx
│   │   ├── (dashboard)/
│   │   │   ├── layout.tsx            # Auth guard layout
│   │   │   ├── dashboard/page.tsx    # Main dashboard
│   │   │   ├── analyze/page.tsx      # Prompt analysis
│   │   │   ├── account/page.tsx      # Account & billing
│   │   │   └── history/page.tsx      # Prompt history
│   │   ├── privacy/page.tsx
│   │   ├── terms/page.tsx
│   │   ├── globals.css
│   │   └── api/
│   │       └── auth/[...nextauth]/route.ts
│   ├── components/
│   │   ├── ui/                       # shadcn components
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── dialog.tsx
│   │   │   └── alert.tsx
│   │   ├── ScoreBreakdown.tsx        # Score chart
│   │   ├── UsageMeter.tsx            # Usage bar
│   │   ├── PromptForm.tsx            # Submit form
│   │   ├── PromptHistory.tsx         # History table
│   │   ├── SuggestionsList.tsx       # Improvement suggestions
│   │   ├── Navigation.tsx
│   │   ├── Footer.tsx
│   │   └── AuthGuard.tsx
│   ├── lib/
│   │   ├── api.ts                    # API client
│   │   ├── auth.ts                   # Auth utils
│   │   ├── supabase.ts               # Supabase client
│   │   └── validators.ts             # Input validation
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useOrg.ts
│   │   └── usePrompts.ts
│   ├── types/
│   │   ├── index.ts                  # All types
│   │   ├── auth.ts
│   │   ├── prompt.ts
│   │   └── subscription.ts
│   ├── store/
│   │   ├── authStore.ts              # Zustand auth
│   │   └── promptStore.ts
│   ├── public/
│   │   ├── logo.svg
│   │   └── favicon.ico
│   ├── .env.local                    # Local env vars
│   ├── .env.production               # Production env
│   ├── next.config.js
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── backend/                           # FastAPI
│   ├── api/
│   │   ├── __init__.py
│   │   ├── main.py                   # Entry point
│   │   ├── auth.py                   # Auth endpoints
│   │   ├── prompts.py                # Prompt endpoints
│   │   ├── subscriptions.py          # Billing endpoints
│   │   └── orgs.py                   # Organization endpoints
│   ├── services/
│   │   ├── __init__.py
│   │   ├── scoring_engine.py         # Scoring logic
│   │   ├── stripe_service.py         # Stripe integration
│   │   └── email_service.py          # Email notifications
│   ├── database/
│   │   ├── __init__.py
│   │   ├── connection.py             # DB connection
│   │   ├── models.py                 # SQLAlchemy models
│   │   └── migrations/
│   │       └── schema.sql            # Schema creation
│   ├── models.py                     # Pydantic models
│   ├── config.py                     # Configuration
│   ├── middleware/
│   │   ├── __init__.py
│   │   ├── auth.py                   # JWT middleware
│   │   ├── rate_limit.py             # Rate limiting
│   │   └── error_handler.py
│   ├── utils/
│   │   ├── __init__.py
│   │   ├── logger.py
│   │   ├── validators.py
│   │   └── helpers.py
│   ├── tests/
│   │   ├── __init__.py
│   │   ├── test_smoke.py             # Smoke tests
│   │   ├── test_scoring.py           # Scoring tests
│   │   ├── test_api.py               # API tests
│   │   └── conftest.py
│   ├── .env                          # Backend env
│   ├── .env.example
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── seed.py                       # Seed script
│   └── main.py                       # Run script
│
├── docs/
│   ├── API.md                        # API documentation
│   ├── SETUP.md                      # Setup guide
│   ├── DEPLOYMENT.md                 # Deployment guide
│   ├── SCHEMA.md                     # Database schema
│   ├── SCORING.md                    # Scoring algorithm
│   └── ARCHITECTURE.md               # System architecture
│
├── .github/
│   └── workflows/
│       ├── ci.yml                    # CI/CD pipeline
│       └── deploy.yml                # Deployment automation
│
├── docker-compose.yml                # Local development
├── docker-compose.prod.yml           # Production setup
├── .env.example                      # Env template
├── .env.local.example
├── .gitignore
├── README.md                         # Main documentation
└── CONTRIBUTING.md
```

---

## 🚀 QUICK START COMMANDS

### Prerequisites
- Docker & Docker Compose
- Node.js 18+
- Python 3.11+
- Supabase account (free)
- Stripe account (test mode)

### Local Development (Fastest)

```bash
# 1. Clone and navigate
git clone <repo>
cd promptsage

# 2. Copy env templates
cp .env.example .env.local
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local

# 3. Update env files with your keys
# Edit .env.local, backend/.env, frontend/.env.local
# Add your Supabase and Stripe test keys

# 4. Start full stack
docker-compose up

# 5. In a new terminal, seed test data
docker-compose exec backend python seed.py

# 6. Run smoke tests
docker-compose exec backend pytest test_smoke.py -v

# 7. Access
# Frontend: http://localhost:3000
# Backend: http://localhost:8000
# API Docs: http://localhost:8000/docs

# Stop services
docker-compose down
```

### Manual Setup (For Debugging)

```bash
# Backend setup
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python main.py  # Runs on http://localhost:8000

# Frontend setup (new terminal)
cd frontend
npm install
npm run dev  # Runs on http://localhost:3000
```

---

## 📝 ENVIRONMENT VARIABLES REFERENCE

### Frontend (.env.local)
```
# API
NEXT_PUBLIC_API_URL=http://localhost:8000

# Stripe (get from Stripe dashboard)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# Supabase (get from Supabase dashboard)
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY

# Backend secret (only used server-side)
STRIPE_SECRET_KEY=sk_test_...
```

### Backend (.env)
```
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/promptsage

# Supabase
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_KEY=YOUR_SERVICE_ROLE_KEY
SUPABASE_ANON_KEY=YOUR_ANON_KEY

# Stripe
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Security
JWT_SECRET=your-super-secret-key-change-in-production

# Environment
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
```

---

## 🧪 TESTING COMMANDS

```bash
# Smoke tests (all in one)
docker-compose exec backend pytest test_smoke.py -v

# Scoring engine tests
docker-compose exec backend pytest tests/test_scoring.py -v

# API tests
docker-compose exec backend pytest tests/test_api.py -v

# Run all tests
docker-compose exec backend pytest -v

# Frontend type check
docker-compose exec frontend npm run type-check

# Build check
docker-compose exec frontend npm run build
```

---

## 📊 TEST USER ACCOUNTS

After seeding, use these to test:

```
Admin User
Email: admin@test.com
Password: test1234
Role: Admin

Member User
Email: member@test.com
Password: test1234
Role: Member

Test Organization: "Test Organization"
Plan: Pro (for testing paid features)
```

---

## 🔑 STRIPE TEST CARDS

Use these in checkout to test billing:

```
Success: 4242 4242 4242 4242
Decline: 4000 0000 0000 0002
3D Secure: 4000 0025 0000 3155

Expiry: Any future date (e.g., 12/25)
CVC: Any 3 digits (e.g., 123)
```

---

## 📱 API ENDPOINTS REFERENCE

### Authentication
```
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/reset-password
POST   /api/auth/confirm-email
```

### Prompts
```
POST   /api/prompts/analyze        # Main endpoint
GET    /api/prompts/history        # Get user's prompts
GET    /api/prompts/{id}           # Get one prompt
DELETE /api/prompts/{id}           # Delete prompt
GET    /api/prompts/export/csv     # Export as CSV
GET    /api/prompts/export/json    # Export as JSON
```

### Organization
```
GET    /api/orgs/current           # Get current org
GET    /api/orgs/members           # List team members
POST   /api/orgs/members           # Add team member
DELETE /api/orgs/members/{id}      # Remove member
```

### Billing
```
GET    /api/subscriptions/current  # Current plan info
POST   /api/subscriptions/upgrade  # Upgrade plan
POST   /api/subscriptions/webhook  # Stripe webhook
GET    /api/subscriptions/plans    # Available plans
GET    /api/subscriptions/usage    # Usage stats
```

---

## 🎯 SCORING CRITERIA & WEIGHTS

| Criterion | Weight | Scoring Factors |
|-----------|--------|-----------------|
| Clarity | 20% | Sentence length, jargon, clarity keywords |
| Objective | 15% | Goal/objective indicators |
| Specificity | 15% | Specific terms, examples, vague terms |
| Structure | 12% | Organization, bullet points, flow markers |
| Context | 12% | Background info, word count |
| Constraints | 10% | Limitations, requirements, rules |
| Task Breakdown | 8% | Steps, sequencing, decomposition |
| Completeness | 6% | Input/output format coverage |
| Tone | 2% | Professionalism, rudeness |

**Algorithm**: `Total = Σ(criterion_score × weight)`

Each criterion scored 0-10, weighted, then summed = 0-10 total.

---

## 🌐 DEPLOYMENT CHECKLIST

### Pre-Deployment
- [ ] All tests passing locally
- [ ] Environment variables configured
- [ ] Stripe keys added (live mode for production)
- [ ] Supabase project created with schema
- [ ] Database migrations run
- [ ] Seed data loaded

### Backend Deployment (Render)
```bash
1. Connect GitHub to Render
2. Create new Web Service
3. Set build command: pip install -r requirements.txt
4. Set start command: uvicorn api.main:app --host 0.0.0.0 --port 8000
5. Add all .env variables in Render dashboard
6. Deploy
```

### Frontend Deployment (Vercel)
```bash
1. Connect GitHub to Vercel
2. Import project
3. Add all environment variables
4. Deploy
```

### Database (Supabase)
```bash
1. Create project at supabase.com
2. Get credentials
3. Run migrations: psql "CONNECTION_URL" < backend/database/migrations/schema.sql
4. Seed test data (optional)
```

---

## 🐛 TROUBLESHOOTING

### Backend won't start
```bash
# Check logs
docker-compose logs backend

# Verify database connection
docker-compose exec backend python -c "import databases; print('OK')"

# Restart
docker-compose restart backend
```

### Frontend build fails
```bash
# Clear cache
rm -rf frontend/.next node_modules

# Reinstall
npm install

# Rebuild
npm run build
```

### Can't connect to Supabase
- Check SUPABASE_URL format (should be https://...)
- Verify SUPABASE_KEY is correct (service role key, not anon key)
- Ensure RLS policies are created

### Stripe integration not working
- Check webhook secret matches (STRIPE_WEBHOOK_SECRET)
- Verify test keys, not live keys
- Check localhost webhook forwarding: `stripe listen --forward-to localhost:8000/api/subscriptions/webhook`

---

## 📚 HELPFUL RESOURCES

### Official Docs
- [Next.js Documentation](https://nextjs.org/docs)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Supabase Guide](https://supabase.com/docs)
- [Stripe Integration](https://stripe.com/docs/api)
- [shadcn/ui Components](https://ui.shadcn.com/)

### Development Tools
- [VS Code + Python Extension](https://code.visualstudio.com/docs/languages/python)
- [Cursor AI](https://cursor.sh/) - For code generation
- [Stripe CLI](https://stripe.com/docs/stripe-cli) - For webhook testing
- [Supabase CLI](https://supabase.com/docs/guides/cli) - For database management

---

## 🤝 SUPPORT & FEEDBACK

### Testing Locally
After each code change:
1. Run smoke tests: `docker-compose exec backend pytest test_smoke.py -v`
2. Check API: `curl http://localhost:8000/health`
3. Review types: `cd frontend && npm run type-check`

### Making Changes
1. Edit code
2. Docker automatically hot-reloads
3. Test endpoint/feature
4. Run full test suite
5. Commit with clear message

### Production Monitoring
- Monitor Vercel deployments at vercel.com/dashboard
- Check Render logs at dashboard.render.com
- Query Supabase metrics at supabase.com/dashboard
- View Stripe transactions at stripe.com/dashboard

---

## ✅ SUCCESS CRITERIA

After setup, verify:

- [ ] Can sign up with new email
- [ ] Can log in with credentials
- [ ] Email confirmation works
- [ ] Can submit a prompt
- [ ] Receive scores and suggestions
- [ ] Can view prompt history
- [ ] Can export as CSV/JSON
- [ ] Can add team member (Pro plan)
- [ ] Can upgrade to Pro with Stripe
- [ ] Usage meter shows correct limits
- [ ] All components responsive on mobile
- [ ] No console errors in browser
- [ ] API returns proper error codes

---

**You're ready to launch! 🎉**

For questions, check the docs/ folder or the troubleshooting section above.
