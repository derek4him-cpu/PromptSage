# PromptSage MVP - Complete Production-Ready Implementation

**PromptSage** is an AI prompt quality analysis SaaS platform that scores prompts across 9 weighted criteria, provides actionable improvement suggestions, and enables team collaboration with usage-based billing.

## 📦 What You Get

This MVP includes:

- ✅ **Full-stack application** (Next.js + FastAPI + Supabase)
- ✅ **Production-ready code** with error handling and validation
- ✅ **Three pricing tiers** (Free, Pro, Enterprise) with Stripe integration
- ✅ **Team collaboration** (up to 3 members on Pro, unlimited on Enterprise)
- ✅ **Deterministic scoring engine** with 9 weighted criteria
- ✅ **Usage tracking** with plan-based limits (25/1000/unlimited)
- ✅ **Export functionality** (CSV, JSON)
- ✅ **Fully tested** with smoke tests, API tests, and scoring tests
- ✅ **Docker Compose** for local development
- ✅ **CI/CD pipeline** with GitHub Actions
- ✅ **Comprehensive documentation**

---

## 🚀 Quick Start (5 minutes)

### Prerequisites
- Docker & Docker Compose
- Git
- Stripe account (free tier OK for testing)
- Supabase account (free tier OK)

### Local Development

```bash
# 1. Clone and setup
git clone <your-repo-url>
cd promptsage

# 2. Create environment files (from templates)
cp .env.example .env.local
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local

# 3. Get your Supabase credentials
# - Go to supabase.com → create project
# - Copy URL and keys to your .env files

# 4. Get Stripe test keys
# - Go to stripe.com → test mode
# - Copy pk_test and sk_test to .env files

# 5. Start everything
docker-compose up

# 6. Seed test data (in new terminal)
docker-compose exec backend python seed.py

# 7. Run smoke tests to verify
docker-compose exec backend pytest test_smoke.py -v

# 8. Open browser
# Frontend: http://localhost:3000
# API: http://localhost:8000
# API Docs: http://localhost:8000/docs

# Test users (after seed)
# Admin: admin@test.com / test1234
# Member: member@test.com / test1234
```

---

## 📊 Scoring Algorithm

Each prompt is scored 0-10 across 9 criteria with specific weights:

| Criterion | Weight | What It Measures |
|-----------|--------|------------------|
| Clarity | 20% | Clear language, short sentences, no jargon |
| Objective | 15% | Explicit goal statement |
| Specificity | 15% | Specific formats, examples, metrics |
| Structure | 12% | Organized with bullet points or steps |
| Context | 12% | Background information provided |
| Constraints | 10% | Limits and requirements defined |
| Task Breakdown | 8% | Decomposed into steps |
| Completeness | 6% | All aspects covered |
| Tone | 2% | Professional and respectful |

**Formula**: `Total Score = Σ(criterion_score × weight)`

### Example Scoring
```
Good prompt:
"Write a Python function that calculates factorial with error handling"

Scores:
- Clarity: 8.0 × 0.20 = 1.6
- Objective: 8.5 × 0.15 = 1.275
- Specificity: 7.0 × 0.15 = 1.05
- Structure: 6.0 × 0.12 = 0.72
- Context: 5.0 × 0.12 = 0.6
- Constraints: 7.0 × 0.10 = 0.7
- Task Breakdown: 4.0 × 0.08 = 0.32
- Completeness: 7.0 × 0.06 = 0.42
- Tone: 8.0 × 0.02 = 0.16

TOTAL SCORE: 6.82/10 ✓
```

---

## 🗂️ Architecture Overview

```
┌─────────────────────────────────────────────────┐
│              Frontend (Next.js)                  │
│  Pages: Landing, Auth, Dashboard, Analysis      │
│  Components: Forms, Charts, Tables               │
└────────────────────┬────────────────────────────┘
                     │ REST API
┌────────────────────▼────────────────────────────┐
│             Backend (FastAPI)                    │
│  Routes: Auth, Prompts, Subscriptions, Orgs      │
│  Services: Scoring, Stripe, Email                │
└────────────────────┬────────────────────────────┘
                     │ SQL/PostgreSQL
┌────────────────────▼────────────────────────────┐
│          Database (Supabase)                     │
│  Tables: Users, Orgs, Prompts, Subscriptions    │
│  Features: RLS, Auth, Real-time (optional)      │
└─────────────────────────────────────────────────┘

External Services:
├── Stripe → Billing & Subscriptions
├── Supabase Auth → User Authentication
└── SendGrid/Resend → Email Notifications (future)
```

---

## 📁 File Structure

```
promptsage/
├── frontend/              # Next.js application
│   ├── app/              # Pages and layouts
│   ├── components/       # Reusable UI components
│   ├── lib/              # Utilities and helpers
│   ├── hooks/            # Custom React hooks
│   ├── store/            # Zustand state management
│   ├── types/            # TypeScript types
│   └── public/           # Static assets
│
├── backend/              # FastAPI application
│   ├── api/              # Route handlers
│   ├── services/         # Business logic
│   ├── database/         # Database models & migrations
│   ├── models.py         # Pydantic schemas
│   ├── config.py         # Configuration
│   ├── seed.py           # Test data seed
│   ├── tests/            # Test suite
│   └── requirements.txt  # Python dependencies
│
├── docs/                 # Documentation
│   ├── API.md            # API reference
│   ├── SETUP.md          # Setup guide
│   ├── DEPLOYMENT.md     # Deployment instructions
│   ├── SCHEMA.md         # Database schema
│   └── SCORING.md        # Scoring algorithm details
│
├── .github/workflows/    # CI/CD pipelines
│   └── ci.yml           # Continuous integration
│
├── docker-compose.yml    # Local development
├── README.md             # This file
└── .env.example          # Environment template
```

---

## 🔐 Security Features

- **Authentication**: Supabase Auth with JWT tokens
- **Row Level Security**: Database policies enforce org-based access
- **Rate Limiting**: Per-plan request limits (5/30/100 req/min)
- **Input Validation**: Pydantic models validate all requests
- **CORS**: Configured for frontend domain only
- **Secrets Management**: Environment variables for all credentials
- **HTTPS**: Enforced in production

---

## 💰 Pricing & Usage Limits

| Plan | Price/Month | Prompts/Month | Team Members | Features |
|------|-------------|---------------|--------------|----------|
| Free | $0 | 25 | 1 | Basic analysis, Score breakdown |
| Pro | $19.99 | 1,000 | 3 | Unlimited team analysis, Export, Bulk operations |
| Enterprise | $99.99 | Unlimited | Unlimited | Custom rules, API access, SLA |

---

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/reset-password` - Reset password

### Prompts (Main Feature)
- `POST /api/prompts/analyze` - Score a prompt (main endpoint)
- `GET /api/prompts/history` - Get user's prompt history
- `GET /api/prompts/{id}` - Get single prompt
- `DELETE /api/prompts/{id}` - Delete prompt
- `GET /api/prompts/export/csv` - Export as CSV
- `GET /api/prompts/export/json` - Export as JSON

### Organization
- `GET /api/orgs/current` - Get current org
- `GET /api/orgs/members` - List team members
- `POST /api/orgs/members` - Add team member
- `DELETE /api/orgs/members/{id}` - Remove member

### Billing
- `GET /api/subscriptions/current` - Current plan
- `POST /api/subscriptions/upgrade` - Upgrade plan
- `GET /api/subscriptions/plans` - Available plans
- `GET /api/subscriptions/usage` - Usage stats

---

## 🧪 Testing

### Run All Tests
```bash
# Backend tests
docker-compose exec backend pytest -v

# Smoke tests (quick verification)
docker-compose exec backend pytest test_smoke.py -v

# Frontend type check
docker-compose exec frontend npm run type-check

# Frontend build test
docker-compose exec frontend npm run build
```

### Manual Testing with curl
```bash
# Check health
curl http://localhost:8000/health

# Get token (use admin@test.com / test1234)
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"test1234"}' | jq -r '.access_token')

# Analyze a prompt
curl -X POST http://localhost:8000/api/prompts/analyze \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Write a function to sort arrays"}'
```

---

## 🚢 Deployment

### Production Checklist
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] Stripe live mode keys added
- [ ] Custom domain configured
- [ ] Database backups enabled
- [ ] Monitoring setup

### Deploy to Vercel (Frontend)
```bash
npm i -g vercel
cd frontend
vercel --prod
# Set environment variables in Vercel dashboard
```

### Deploy to Render (Backend)
```
1. Connect GitHub repo to Render
2. Create Web Service
3. Build command: pip install -r requirements.txt
4. Start command: uvicorn api.main:app --host 0.0.0.0 --port 8000
5. Add environment variables
6. Deploy
```

### Database (Supabase)
```
1. Create Supabase project
2. Run SQL migrations from backend/database/migrations/
3. Run backend/seed.py for test data
4. Enable backups and monitoring
```

---

## 📈 Performance & Scaling

### Database Optimization
- Indexed tables for fast queries: org_id, user_id, created_at
- Efficient JSONB storage for scores
- Pagination on history endpoint (default: 20 items)

### Caching Strategy
- Plans cached for 1 hour
- User sessions cached in browser
- API responses cacheable via ETags

### Rate Limiting
- Free: 5 requests/minute
- Pro: 30 requests/minute
- Enterprise: 100 requests/minute

---

## 🐛 Troubleshooting

### Backend won't start
```bash
docker-compose logs backend
docker-compose restart backend
```

### Can't connect to Supabase
- Verify URL format: `https://project.supabase.co`
- Check key is service_role_key, not anon_key
- Ensure RLS policies are created

### Stripe integration failing
- Verify webhook secret matches
- Check test vs. live keys
- Run: `stripe listen --forward-to localhost:8000/api/subscriptions/webhook`

### Database migrations failed
```bash
# Manually run SQL
docker-compose exec postgres psql -U postgres -d promptsage < backend/database/migrations/schema.sql
```

---

## 📚 Documentation Files

- **Build Plan** (`promptsage-build-plan.md`) - 7-day development roadmap
- **Complete Code** (`promptsage-complete-code.md`) - Full codebase
- **Quick Start** (`promptsage-quickstart.md`) - Commands and file structure
- **Advanced Guide** (`promptsage-advanced-guide.md`) - API testing, security, monitoring

---

## 🤝 Support & Next Steps

### What's Included
✅ Landing page with pricing  
✅ User authentication  
✅ Dashboard with usage meter  
✅ Prompt analysis page  
✅ Score breakdown visualization  
✅ Improvement suggestions  
✅ Prompt history with export  
✅ Team management (Pro plan)  
✅ Stripe billing integration  
✅ Email confirmation  
✅ Password reset  
✅ Mobile responsive UI  
✅ Dark/light mode ready  

### Future Enhancements
- [ ] PDF export
- [ ] Bulk import/analysis
- [ ] Custom scoring rules per org
- [ ] API key for programmatic access
- [ ] Webhook notifications
- [ ] Advanced analytics
- [ ] A/B testing framework
- [ ] Mobile apps (iOS/Android)

### Getting Help
1. Check documentation in `docs/` folder
2. Review troubleshooting section above
3. Check API documentation at `http://localhost:8000/docs`
4. Review test files for usage examples

---

## 💡 Key Decisions

- **Next.js**: Server components for better performance
- **FastAPI**: Async Python for scalability
- **Supabase**: Managed PostgreSQL with Auth built-in
- **Stripe**: Industry-standard billing
- **Zustand**: Minimal state management
- **Tailwind + shadcn**: Clean, accessible UI
- **Deterministic Scoring**: Reproducible, explainable results

---

## 📝 License

MIT License - Free to use and modify for personal/commercial use.

---

## 🎯 Success Criteria

After deployment, verify:
- [ ] Sign up works (email confirmation)
- [ ] Login works
- [ ] Can submit prompt and get scores
- [ ] Suggestions are actionable
- [ ] Usage meter reflects limits
- [ ] Can export history
- [ ] Can add team members (Pro)
- [ ] Stripe upgrade works
- [ ] Mobile is fully responsive
- [ ] No console errors
- [ ] API responds in <200ms

---

**You're ready to launch PromptSage! 🚀**

Start with: `docker-compose up` then visit `http://localhost:3000`

All 4 documentation files provide complete setup, code, testing, and deployment information.
