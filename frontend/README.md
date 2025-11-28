# PromptSage Frontend

A modern Next.js frontend for PromptSage - an AI prompt quality analysis SaaS platform.

## Features

- 🎯 **Landing Page** - Hero section with features and CTAs
- 🔐 **Authentication** - Signup and login with JWT tokens
- 📊 **Dashboard** - Analyze prompts and view scores
- 💯 **Scoring System** - 9 weighted criteria scoring
- 💡 **Suggestions** - Actionable improvement recommendations
- 📈 **Usage Tracking** - Monitor your monthly prompt limit
- 📝 **History** - View and manage analyzed prompts
- 📤 **Export** - Download prompts as CSV

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand with persistence
- **API Client**: Axios
- **Notifications**: Sonner (toast notifications)

## Getting Started

### Prerequisites

- Node.js 18+ installed
- Backend API running on http://localhost:8000

### Installation

1. Install dependencies:

```bash
npm install
```

2. Create environment file:

```bash
# Copy the example file
cp .env.example .env.local
```

3. Update `.env.local` with your backend URL:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build

Build for production:

```bash
npm run build
```

Start production server:

```bash
npm start
```

## Project Structure

```
frontend/
├── app/                    # Next.js app router pages
│   ├── page.tsx           # Landing page
│   ├── layout.tsx         # Root layout
│   ├── globals.css        # Global styles
│   ├── auth/              # Authentication pages
│   │   ├── login/
│   │   └── signup/
│   └── dashboard/         # Dashboard page
├── components/            # Reusable components
│   ├── Button.tsx
│   ├── Input.tsx
│   ├── Card.tsx
│   ├── Header.tsx
│   ├── PromptForm.tsx
│   └── PromptScoreDisplay.tsx
├── lib/                   # Utilities and services
│   ├── store.ts          # Zustand store
│   └── api.ts            # API client
├── middleware.ts          # Auth middleware
├── tailwind.config.ts    # Tailwind configuration
└── tsconfig.json         # TypeScript configuration
```

## Features

### Authentication

- Signup with email, password, and full name
- Login with email and password
- JWT token stored in localStorage via Zustand
- Protected routes with middleware

### Prompt Analysis

- Submit prompts for scoring
- View scores across 9 criteria:
  - Clarity (20%)
  - Objective (15%)
  - Specificity (15%)
  - Structure (12%)
  - Context (12%)
  - Constraints (10%)
  - Task Breakdown (8%)
  - Completeness (6%)
  - Tone (2%)
- Get actionable improvement suggestions
- View total score out of 100

### Dashboard

- Prompt input form
- Real-time score display
- Usage tracking and limits
- Recent prompts history
- Export functionality
- Delete prompts

## API Integration

The frontend connects to the FastAPI backend at:
- Base URL: http://localhost:8000
- Auth endpoints: `/api/auth/*`
- Prompt endpoints: `/api/prompts/*`
- Organization endpoints: `/api/orgs/*`
- Subscription endpoints: `/api/subscriptions/*`

## State Management

Zustand is used for global state with localStorage persistence:

- **Auth State**: user, token, isAuthenticated
- **Organization State**: currentOrg, organizations
- **Prompts State**: prompts, selectedPrompt
- **Actions**: setUser, setOrg, addPrompt, logout, etc.

## Styling

Tailwind CSS with:
- Dark mode support
- Responsive design
- Custom color scheme
- Professional SaaS UI

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

## Environment Variables

Create a `.env.local` file with:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Testing

1. Start the backend API server
2. Run `npm run dev`
3. Visit http://localhost:3000
4. Test signup flow
5. Test prompt analysis
6. Test dashboard features

## Troubleshooting

### Cannot connect to API

- Ensure backend is running on http://localhost:8000
- Check NEXT_PUBLIC_API_URL in .env.local
- Verify CORS is enabled in backend

### Authentication issues

- Clear localStorage and try again
- Check token in browser DevTools
- Verify backend auth endpoints are working

### Build errors

- Delete `.next` folder and rebuild
- Clear node_modules and reinstall dependencies
- Check TypeScript errors with `npm run lint`

## License

MIT

