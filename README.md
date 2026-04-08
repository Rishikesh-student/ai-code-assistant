# CodeMind — AI Code Assistant

A full-stack AI-powered code review and debugging assistant built with Next.js, Supabase, and Google Gemini.

## ☁️ Cloud Architecture (for project report)

| Layer | Service | Type |
|-------|---------|------|
| Frontend + Backend | **Vercel** | PaaS (Platform as a Service) |
| Database + Auth | **Supabase** | DBaaS (Database as a Service) |
| AI Inference | **Google Gemini API** | AIaaS (AI as a Service) |

## Tech Stack

- **Framework**: Next.js 15 (App Router) — Frontend + Backend in one repo
- **Styling**: Tailwind CSS
- **Auth**: Supabase Auth (email/password, JWT sessions)
- **Database**: Supabase PostgreSQL with Row Level Security
- **AI**: Google Gemini 2.0 Flash via `@google/generative-ai`
- **Deployment**: Vercel (free tier)

## Features

- ✅ User authentication (signup, login, logout)
- ✅ Protected routes via Next.js middleware
- ✅ Multi-turn AI chat with conversation history
- ✅ Chat sessions stored per-user in Supabase
- ✅ Row Level Security — users only see their own data
- ✅ Code syntax highlighting in responses
- ✅ Markdown rendering with code blocks
- ✅ Delete chat sessions
- ✅ Responsive sidebar layout

---

## Setup Guide

### 1. Clone and install

```bash
git clone <your-repo-url>
cd ai-code-assistant
npm install
```

### 2. Set up Supabase

1. Go to [supabase.com](https://supabase.com) → Create new project
2. Go to **SQL Editor** → paste the contents of `supabase-schema.sql` → Run
3. Go to **Settings → API** → copy:
   - Project URL
   - `anon` public key
4. Go to **Authentication → Settings** → set **Email Confirm** to **OFF** (for easier testing)

### 3. Get Gemini API Key

1. Go to [aistudio.google.com](https://aistudio.google.com/app/apikey)
2. Create an API key (free tier gives plenty of quota)

### 4. Configure environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
GEMINI_API_KEY=your-gemini-key
```

### 5. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Deploy to Vercel

1. Push code to GitHub
2. Go to [vercel.com](https://vercel.com) → Import repository
3. Add all 3 environment variables in Vercel dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
4. Deploy → Done! 🚀

---

## Project Structure

```
ai-code-assistant/
├── app/
│   ├── api/
│   │   ├── chat/route.ts        ← Gemini AI + DB save
│   │   ├── sessions/route.ts    ← Fetch/delete sessions
│   │   └── auth/signout/route.ts
│   ├── dashboard/
│   │   ├── layout.tsx           ← Auth guard
│   │   └── page.tsx             ← Chat page (server component)
│   ├── login/page.tsx
│   ├── signup/page.tsx
│   ├── layout.tsx
│   ├── page.tsx                 ← Landing page
│   └── globals.css
├── components/
│   └── ChatInterface.tsx        ← Full chat UI
├── lib/
│   └── supabase/
│       ├── client.ts            ← Browser Supabase client
│       └── server.ts            ← Server Supabase client
├── types/index.ts
├── middleware.ts                ← Route protection
├── supabase-schema.sql          ← DB setup script
└── .env.local.example
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat` | Send message, get AI response |
| GET | `/api/sessions?sessionId=` | Fetch messages for a session |
| DELETE | `/api/sessions?sessionId=` | Delete a session + messages |
| POST | `/api/auth/signout` | Sign out user |

All endpoints require authentication via Supabase session cookie.
