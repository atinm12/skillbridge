# SkillBridge

**Live app:** https://skillbridge-mrha.vercel.app

## The problem it solves

Students learn skills in their courses but can't easily tell how those skills line up with a job they want. SkillBridge compares what a student is working on in school against their dream job, or any job they're interested in, to show what they've learned and what they could improve.

## Main features

- **AI skill gap analysis** with an overall match score.
- **Requirement-by-requirement comparison** of the student's profile against the job description.
- **Recommendations** for projects that close the most important gaps.

## How to use it

1. Sign in with an email link. To sign in instantly next time, set a password on the **Account** page and choose **Use a password** on the sign-in page.
2. Go to **New analysis** and fill in your coursework, skills, and experience.
3. Paste the job description.
4. Click **Analyze my fit** and let the AI run the analysis.
5. View your results.

## Technologies and how they fit together

Next.js with TypeScript and Tailwind CSS builds the pages, and the database and AI calls run in Server Actions. Supabase handles sign-in and the Postgres database, and OpenAI produces the analysis in a fixed JSON format.

## Running it locally

Run `npm install`, then create a new Supabase project. The full steps are in [Setup details](#setup-details) below.

## Required environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key |
| `OPENAI_API_KEY` | OpenAI API key (server only) |
| `OPENAI_MODEL` | OpenAI model (optional, defaults to `gpt-5.4-mini`) |

## How the analysis works

The server sends the student's profile and the job description to OpenAI, with instructions to identify the job's requirements and compare them to the student's coursework, skills, and experience. The server then calculates the match score.

## How the database is structured

- **Profile:** the student's coursework, skills, and experience.
- **Analysis:** the job title, company, job description, score, AI result, and date.

## Deployment

SkillBridge is deployed on Vercel at **https://skillbridge-mrha.vercel.app**, and every push to `main` redeploys it. The four environment variables are set in the Vercel project settings, and the live URL and its `/auth/callback` are added to Supabase under **Authentication → URL Configuration**.

## Limitations

Sign-in with the real Supabase project has been confirmed. The automated tests and the full end-to-end review used local stand-ins for Supabase and OpenAI, so see [REVIEW.md](REVIEW.md) for exactly what has been checked against the real services.

---

## Setup details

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

Open [http://localhost:3000](http://localhost:3000), enter your email, and click the link in the email **in the same browser**. After that, you can set a password under **Account** and use **Use a password** to sign in without waiting for an email (useful for demos, since Supabase's free email service only sends a few links per hour).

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

See [SPEC.md](SPEC.md) for the product spec, data model, and architecture.
