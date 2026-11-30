# SkillBridge — Product & Technical Spec

## 1. Product

**SkillBridge** helps college students see how the skills they built in class map to real job requirements. A student describes their coursework, skills, and projects once, pastes a job description, and gets an AI-generated skill gap analysis plus three concrete projects that would close the most important gaps. Every analysis is saved so the student can revisit it later.

**Problem:** Students learn skills through coursework but struggle to translate "15-213 Computer Systems" or "a group project in Data Science" into the language of job postings, and they don't know what to build next to become a stronger candidate.

**Non-goals (out of scope for the ~8 hour build):** resume upload/parsing, job search or scraping, multiple profiles per user, sharing analyses, editing past analyses, team/advisor accounts, payments, mobile app.

## 2. Target User

- Undergraduate and master's students (initially CMU) applying for internships or first full-time roles.
- Comfortable pasting text, not necessarily experienced at reading job descriptions critically.
- Primary need: "Am I qualified for this, what am I missing, and what should I build next?"

## 3. Core Features

| # | Feature | Description |
|---|---------|-------------|
| 1 | Student profile | Three free-text fields: **Coursework**, **Technical skills**, **Projects & experience**. Saved per user and pre-filled on each new analysis. |
| 2 | Job description input | A single large textarea to paste a posting, plus optional job title and company fields. |
| 3 | AI comparison | Server sends profile + job description to OpenAI and receives structured JSON (validated with Zod). |
| 4 | Gap analysis + 3 projects | Results page shows a match score, a short summary, skills grouped as **Strong match / Partial match / Missing**, and exactly **three** recommended projects. |
| 5 | Saved history | Each analysis is stored in Supabase. A dashboard lists past analyses; clicking one reopens the full result. Users can delete an analysis. |
| 6 | Authentication | Supabase email magic-link sign-in so each student's data is private. |

## 4. User Flow

```
Landing page ──► Sign in (magic link email) ──► Dashboard
                                                  │
                    ┌─────────────────────────────┤
                    ▼                             ▼
          "New analysis" (/analyze)        Past analysis card
          1. Review/edit profile               │
             (pre-filled, auto-saved)          ▼
          2. Paste job description      Result page (/analyses/[id])
          3. Click "Analyze"                   ▲
                    │  (loading state ~5–15s)  │
                    └──────────────────────────┘
```

1. **First visit:** student lands on `/`, reads a one-line pitch, signs in with their email.
2. **Dashboard (`/dashboard`):** empty state prompts "Run your first analysis." Later it lists past analyses (job title, company, match score, date).
3. **New analysis (`/analyze`):** a two-step form on one page. Step 1 is the profile (pre-filled from the last save). Step 2 is the job description. Submitting saves the profile, calls the AI, stores the result, and redirects to the result page.
4. **Result (`/analyses/[id]`):** match score ring with summary and Required/Preferred coverage bars; a Recharts stacked bar of Strong/Developing/Missing by priority (hover shows the skills); a "Biggest gaps" list; a skill-by-skill assessment with explanations and quoted evidence; three recommendation cards with steps and a deliverable. Buttons at top and bottom return to the form to analyze another job.

## 5. Data Structure

### Supabase tables (Postgres)

**`profiles`** — one row per user, the student's latest background
| column | type | notes |
|---|---|---|
| `user_id` | `uuid` PK, FK → `auth.users.id` | |
| `coursework` | `text` | |
| `skills` | `text` | |
| `experience` | `text` | projects, internships, jobs |
| `updated_at` | `timestamptz` | default `now()` |

**`analyses`** — one row per job comparison
| column | type | notes |
|---|---|---|
| `id` | `uuid` PK | default `gen_random_uuid()` |
| `user_id` | `uuid` FK → `auth.users.id` | |
| `job_title` | `text` | user-entered or AI-extracted |
| `company` | `text` nullable | |
| `job_description` | `text` | raw pasted text |
| `profile_snapshot` | `jsonb` | copy of the profile at analysis time, so old results stay accurate if the profile changes |
| `match_score` | `int` | 0–100, duplicated from `result` for easy listing |
| `result` | `jsonb` | the AI output below |
| `created_at` | `timestamptz` | default `now()` |

**Row Level Security** is enabled on both tables. `profiles`: users can read and write only their own row. `analyses`: users can select, insert, and delete only rows where `user_id = auth.uid()`; saved analyses cannot be updated. The `anon` role has no table privileges.

### AI result shape (`result` jsonb, validated by Zod)

```ts
type AnalysisResult = {
  summary: string;                    // 2–3 sentences
  profileNote: string | null;         // set when the profile is too thin to judge some skills
  requirements: {                     // skills/qualifications extracted from the job, ~6–15
    skill: string;
    category: "technical" | "professional" | "qualification";
    importance: "required" | "preferred";
    status: "strong" | "developing" | "missing";
    explanation: string;              // 1–2 sentences, addressed to the student
    evidence: string[];               // exact quotes from the student's profile; [] when missing
  }[];
  projects: {                         // exactly 3
    title: string;
    kind: "project" | "learning";
    description: string;              // uses the job's stack and domain; never just "learn X"
    deliverable: string;              // what the student can show an employer at the end
    skillsAddressed: string[];        // names of missing/developing requirements it closes
    steps: string[];                  // 3–5 concrete steps
    estimatedTime: string;            // e.g. "2 weekends"
    difficulty: "beginner" | "intermediate" | "advanced";
  }[];
  matchScore: number;                 // computed on the server, see below
  model: string;                      // OpenAI model that produced it
};
```

**Match score** = percentage of extracted requirements with demonstrated evidence (status Strong or Developing), rounded. It measures skill coverage, not the probability of being hired, and the results page says so.

**Grounding rules enforced on the server** (`lib/analyze.ts`, `finalizeResult`): every evidence quote must appear in the student's profile (ignoring case and whitespace), or it is dropped. A Strong/Developing skill left with no evidence is downgraded to Missing. Duplicate skills are removed, and fewer than 3 projects is treated as an invalid response.
```

## 6. Technical Architecture

```
Browser (React, Tailwind)
   │  form submit (Server Action)
   ▼
Next.js App Router on Vercel / localhost
   ├── Server Components: read profile & analyses from Supabase
   ├── Server Action `runAnalysis()`:
   │      1. verify session (Supabase SSR client)
   │      2. upsert profile
   │      3. call OpenAI (structured output, Zod schema)
   │      4. insert analysis row
   │      5. redirect to /analyses/[id]
   └── proxy.ts (Next 16's name for middleware): refresh Supabase session, protect /dashboard, /analyze, /analyses/*
   │                         │
   ▼                         ▼
Supabase (Auth + Postgres + RLS)     OpenAI API (server-side only)
```

### Stack
- **Next.js 16 (App Router) + TypeScript** — Cache Components is turned off to keep rendering simple; server components for data reads, a server action for the analysis so the OpenAI key never reaches the browser.
- **Tailwind CSS** — styling; a small set of hand-built components (Button, Card, Textarea, Badge, ScoreRing). No component library needed.
- **OpenAI API** — `openai` Node SDK with Responses API with structured outputs (`zodTextFormat`) so the response always matches the Zod `ModelOutput` schema. Model read from `OPENAI_MODEL` (default `gpt-5.4-mini`). The key is only read in `lib/analyze.ts`, which imports `server-only`.
- **Supabase** — `@supabase/ssr` for cookie-based auth in Next.js; Postgres for storage; RLS for privacy.
- **Zod** — one schema shared by the OpenAI call and the result-rendering types.
- **Recharts** — one chart on the results page (skill breakdown). Status colors (Strong/Developing/Missing) are always paired with an icon and label.

### Project layout
```
app/
  page.tsx                  landing + sign-in
  sign-in-form.tsx          magic-link form (client component)
  auth/actions.ts           signIn / signOut server actions
  auth/callback/route.ts    magic-link code exchange
  (app)/layout.tsx          signed-in shell: header + requireUser()
  (app)/dashboard/page.tsx  history list
  (app)/analyze/page.tsx    profile + job description form
  (app)/analyze/actions.ts  runAnalysis server action
  (app)/analyses/[id]/page.tsx  result view (+ delete action)
components/                 UI pieces (result view, skill chart, analysis list, delete button, nav)
lib/
  supabase/env.ts           reads Supabase env vars
  supabase/server.ts        server client + requireUser()
  openai.ts                 client + prompt
  schema.ts                 Zod AnalysisResult
proxy.ts
supabase/migrations/        tables + RLS policies (one migration file)
.env.example
```

### Environment variables
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
OPENAI_API_KEY=
OPENAI_MODEL=
```

### Prompt approach
System instructions (in `lib/analyze.ts`) tell the model to: extract 6–15 requirements and skip boilerplate; compare each against the profile; classify as Strong / Developing / Missing; explain each; quote evidence verbatim from the profile; never invent experience and say when the profile is too thin; and recommend exactly 3 projects or learning activities targeting the most important gaps. Student and job text are wrapped in tags and treated as data, not instructions.

### Error handling (kept minimal)
- Input length limits (job description ≤ 15k chars) and required-field checks.
- If the OpenAI call fails or returns invalid data, show an inline error and keep the form contents; no analysis is saved. Specific messages cover a missing or invalid API key, rate limits or no credits, timeouts, cut-off responses, refusals, and malformed output.
- An `error.tsx` boundary catches unexpected failures on signed-in pages.
- `npm run test:analysis` checks the grounding and scoring rules with a mocked response, and runs a live analysis when `OPENAI_API_KEY` is set.
