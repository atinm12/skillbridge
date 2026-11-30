# SkillBridge

Helps college students see how their coursework, skills, and projects match a specific job. A student pastes a job description, and SkillBridge uses AI to classify each job requirement as Strong, Developing, or Missing (with evidence quoted from the student's profile), computes a skill-match score, and recommends three concrete projects to close the gaps. Every analysis is saved so students can come back to it.

See [SPEC.md](SPEC.md) for the product spec, data model, and architecture.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · OpenAI API · Supabase (Auth + Postgres) · Recharts · Zod

## Setup

### 1. Install

```bash
npm install
```

### 2. Create a Supabase project

1. Create a free project at [supabase.com](https://supabase.com).
2. **Create the tables:** open **SQL Editor → New query**, paste the contents of [`supabase/migrations/20261130000000_init.sql`](supabase/migrations/20261130000000_init.sql), and click **Run**. (With the Supabase CLI you can instead run `supabase link` then `supabase db push`.)
3. **Allow the sign-in redirect:** go to **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** add `http://localhost:3000/auth/callback`

   When you deploy, add your production URL and `https://<your-domain>/auth/callback` here too.

### 3. Add environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where to find it | Exposed to browser? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL | Yes (public by design) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → `anon` `public` key | Yes (public by design, protected by RLS) |
| `OPENAI_API_KEY` | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | **No**, server only |
| `OPENAI_MODEL` | Optional, defaults to `gpt-5.4-mini` | No |

Never put the Supabase **service role** key in this app. It isn't needed.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), enter your email, and click the link in the email **in the same browser**.

## How saved analyses are secured

- Students sign in with a Supabase email magic link. Each analysis row stores the student's `user_id`.
- Both tables have **Row Level Security**. Policies only allow a signed-in user to read, create, or delete rows where `user_id = auth.uid()`. Saved analyses can't be edited. Signed-out requests have no table access at all.
- The browser only has the public anon key. All database reads and writes happen in Server Components and Server Actions using the student's own session cookie, so RLS applies to every query.
- The OpenAI key is only read in `lib/analyze.ts`, which is marked `server-only`.

## Testing

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` runs the Vitest suite (scoring, AI response validation, incomplete profiles, AI failures, and the save/delete server actions). OpenAI, Supabase, and Next.js are mocked, so no credentials are needed. GitHub Actions runs all four commands on every push and pull request (`.github/workflows/ci.yml`). See [REVIEW.md](REVIEW.md) for the latest review and test results.

`npm run test:analysis` checks the evidence-grounding and scoring rules with a mocked AI response. When `OPENAI_API_KEY` is set it also runs two live analyses (a related role and a mismatched one) and checks the results are sensible.

### Manual end-to-end check

1. Sign in, go to **New analysis**, fill in your profile and paste a job description, click **Analyze my fit**.
2. You land on the results page. Refresh it: the results are still there.
3. Click **My analyses** in the header. The analysis is listed with its score and skill counts. Refresh: still listed.
4. Open it from the list: the same results load.
5. Click **Delete → Delete** (on the list or the results page). It disappears from the list and stays gone after a refresh.
6. Sign out, sign in with a different email: the first account's analyses are not visible.

## Demo limitations

- **Email sending:** Supabase's built-in email service only sends a few magic-link emails per hour per project. For a class demo, sign in ahead of time, or add a custom SMTP provider under **Authentication → Emails**.
- **Same browser:** magic links must be opened in the browser that requested them.
- **AI cost and latency:** each analysis is one OpenAI request, usually 15–45 seconds. There is no rate limiting beyond OpenAI's own limits.
- **Advice, not a verdict:** the match score is skill coverage based only on what the student wrote. It isn't a prediction of being hired.
