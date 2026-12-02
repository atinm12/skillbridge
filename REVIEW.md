# SkillBridge Reliability Review

**Date:** November 30, 2026
**Scope:** Full codebase review, automated tests, CI, and an end-to-end walkthrough of the app.

## Important limitation

> **Update:** a real Supabase project has since been connected and the app is deployed. See [section 6](#6-real-services-and-deployment) for what was checked against real services.

At the time of the review, no real Supabase project or OpenAI API key was available during this review (there is no `.env.local`). So:

- **Not tested against real services:** real magic-link email sign-in, a real Supabase project, and real OpenAI model output. These still need a manual check once credentials are added (see the checklist in [README.md](README.md#manual-end-to-end-check)).
- **What was tested instead:**
  - Automated tests mock OpenAI, Supabase, and Next.js.
  - The database migration and Row Level Security policies were run against a real local PostgreSQL 18 database (with a stand-in for Supabase's `auth` schema) in an earlier step.
  - The end-to-end walkthrough ran the real app in a browser against local stand-ins for the Supabase API and the OpenAI Responses API (details below).

## 1. Automated tests

**Framework:** Vitest 5 (added; compatible with the existing TypeScript setup). Run with `npm test`.

**Result when last run:** 5 test files, 53 tests, all passing (`npm test`, Node 26 locally; also run on Node 24).

| File | What it covers | Tests |
|---|---|---|
| `tests/match-score.test.ts` | Skill match score: strong + developing count as evidence, rounding, 0 and 100 cases, ungrounded evidence doesn't count, duplicate skills can't inflate the score, a model-supplied score is ignored | 6 |
| `tests/ai-response-validation.test.ts` | Zod schema accepts valid output and rejects missing fields, bad enums, wrong types, null, and invalid stored scores; `finalizeResult` grounding rules (whitespace/case/smart quotes, invented quotes, `...` quotes, one-letter skills, duplicate quotes), project count | 11 |
| `tests/profile-input.test.ts` | Incomplete profiles: empty, whitespace-only, and absent fields; optional experience/company; very short real entries; job description length limits; trimming; analysis of a thin profile | 8 |
| `tests/analyze-fit.test.ts` | OpenAI call with the client mocked: request shape, model override, missing API key (no request made), 401, 429, out-of-credits, 404, 500, timeout, network failure, malformed JSON, length cut-off, incomplete response, refusal, null/wrong-shape/invalid-enum output, too few projects | 18 |
| `tests/server-actions.test.ts` | `runAnalysis` and `deleteAnalysis` with Supabase and Next.js mocked: validation stops before any database/AI call, successful save payload and redirect, AI failure saves nothing, internal errors are hidden, profile/analysis save failures, invalid delete IDs, delete success, delete of a missing or another user's row, delete errors | 10 |

The existing `npm run test:analysis` script was also run: its post-processing check passed and its live OpenAI test was skipped (no key).

## 2. Continuous integration

Added `.github/workflows/ci.yml`. On every push and pull request it runs, on Node 22: `npm ci`, `npm run lint`, `npm run typecheck` (`next typegen && tsc --noEmit`), `npm test`, and `npm run build`. It uses placeholder Supabase values and needs no secrets.

**Verified locally:** the same sequence, starting from a clean `npm ci`, passed on Node 26. Tests and build also passed on Node 24. **Verified on GitHub (later):** after the repository was published at https://github.com/atinm12/skillbridge, the first workflow run completed successfully on Node 22.

## 3. Issues found and fixed

| # | Issue | Impact | Fix | How it was caught |
|---|---|---|---|---|
| 1 | Evidence quotes shorter than 2 characters were always rejected | A student with skill "C" or "R" had those skills downgraded to Missing | Removed the length floor | Code review |
| 2 | Short quotes matched anywhere as substrings | "R" matched any "r" in the profile, so weak evidence could pass | Quotes under 4 characters must match a whole word | Code review |
| 3 | Malformed or schema-invalid AI output was reported as "We couldn't reach the AI service" | Misleading error. The OpenAI SDK throws `SyntaxError` from `responses.parse`, which fell into the network-error branch | Error mapping now separates connection errors, API status errors, length cut-offs, and output parsing errors | Code review; confirmed in the end-to-end run, where the SDK threw `SyntaxError: invalid structured output JSON` |
| 4 | Fixing #3 first used `OpenAI.LengthFinishReasonError`, which doesn't exist on the client class | `instanceof undefined` would have thrown a `TypeError` inside the error handler | Import `LengthFinishReasonError` from `openai/error` | Caught by the new `analyze-fit` test before commit |
| 5 | A single-character skills entry ("C") failed validation | Valid students blocked | Minimum skills length lowered to 1 | Caught by the new `profile-input` test |
| 6 | Fields missing from submitted form data produced a Zod type error ("expected string") | Confusing message | Missing fields are treated as empty, so the student sees "... is required." | Code review |
| 7 | Pressing Enter in a field while an analysis was running could submit again | A second paid OpenAI request | Submit is ignored while one is pending | Code review; verified end to end (one OpenAI request after a second submit attempt) |
| 8 | Duplicate evidence quotes or project titles from the model caused duplicate React keys | Console warnings, possible rendering glitches | Evidence is deduplicated; list keys use indexes | Code review |
| 9 | Supabase sign-in errors were shown raw (e.g. "email rate limit exceeded") | Unclear to students | Friendly messages, with a specific one for rate limits | Code review |
| 10 | Opening a deleted or someone else's analysis showed Next's bare 404 | Dead end for students | Added an "Analysis not found" page with links to My analyses and New analysis | End-to-end review |

## 4. End-to-end review

**Setup:** The real app ran with `next dev`. It was pointed at two throwaway local services written for this review (not committed):

- **OpenAI stand-in:** the SDK used it via `OPENAI_BASE_URL`, so the real `analyzeFit`, SDK parsing, Zod validation, and grounding all ran. Special job titles made it return a 429 or malformed JSON.
- **Supabase stand-in:** an in-memory auth + REST subset that filters rows by the signed-in user.

Sessions for two test users were set as Supabase auth cookies in the browser pane.

| Area | What was done | Result |
|---|---|---|
| Sign-in state | Opened `/` with a session | Redirected to My analyses; header shows the user; empty state shown |
| Missing fields | Submitted the empty form | Blocked; 4 required fields flagged; nothing sent to the server |
| Submit profile + job | Filled a realistic profile and backend internship posting, submitted | Loading state shown ("Analyzing…", rotating status); request order was save profile → OpenAI → save analysis → redirect |
| Double submit | Triggered a second submit while pending | Only one OpenAI request made |
| AI analysis display | Results page | 57% score (4 of 7 requirements with evidence, as expected); an invented AWS quote was dropped and AWS shown as Missing with an explanation |
| Chart and recommendations | Results page | Recharts skill breakdown rendered; three recommendations with "Closes", steps, "You'll have", difficulty, time |
| Weak match | iOS internship posting | 33% score, "Early stage" badge, profile-gap note shown |
| Save and reopen | Refreshed results page; opened My analyses; refreshed; opened from list | Results persisted after refresh; listed with score and status counts; reopened correctly |
| Profile prefill | Returned to New analysis | Saved profile pre-filled |
| API errors | Rate-limited request; malformed AI response | Clear messages ("busy right now", "unexpected response"); all fields kept their values; no analysis saved |
| Isolation | Signed in as a second user | Empty list; first user's analysis URL returned 404 (now the friendly not-found page) |
| Delete | Deleted from the results page, then from the list; refreshed after each | Removed, returned to the list, still gone after refresh; deleted URL shows not-found |
| Sign out | Clicked Sign out, then visited `/dashboard` | Session cleared; redirected to sign-in |
| Mobile (375px) and desktop | Results page, list, and form at both sizes | No horizontal overflow; layouts stack correctly on mobile |
| Errors | Browser console and server log | No app errors. Only dev live-reload WebSocket messages (a preview-pane limitation), the intentional 404s, and server logs for the two intentional failures |

## 5. Known limitations and suggestions (not changed)

- **Real services untested here.** Run the README's manual checklist once Supabase and OpenAI keys are set, and run `npm run test:analysis` for live model output.
- **Magic-link redirect** uses the request's `Origin` header. Supabase only allows redirects to URLs on the project's allowlist, so this is safe, but the allowlist must include the deployed URL.
- **No app-level rate limiting** on analyses beyond OpenAI's own limits. Acceptable for a class project; worth adding before any public launch.
- **Prompt injection:** student and job text are wrapped in tags and the model is told to treat them as data. That reduces the risk but doesn't remove it. Server-side grounding still prevents invented evidence from being shown.
- **Old saved results:** analyses saved in an earlier result format show a "saved in an older format" message instead of crashing.

## 6. Real services and deployment

Checked after real credentials were added (December 2026).

**Supabase (real project)**
- **Issue found and fixed:** sign-in failed with "We couldn't send a sign-in link". The cause was a misconfigured `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`: it ended in `/rest/v1/`, so auth requests went to a path that doesn't exist. Removing the suffix fixed it. No code change was needed.
- **Verified with requests to the project:**
  - The auth API accepts the publishable key, and email sign-in is enabled.
  - The `profiles` and `analyses` tables exist and refuse signed-out requests (`401`, `permission denied`), as the RLS setup intends.
- **Verified by the student:** a magic-link email arrived and signed in successfully on `localhost`.

**Deployment (Vercel)**
- Live at **https://skillbridge-mrha.vercel.app**, built from the GitHub repository.
- **Verified with HTTP requests to the live site:**
  - `/` returns 200 with the SkillBridge landing page.
  - `/dashboard`, `/analyze`, and `/analyses/<id>` redirect signed-out visitors to `/`.
  - `/auth/callback` without a code redirects to `/?error=link`, and unknown paths return 404.
  - The JavaScript sent to the browser contains no OpenAI key, `OPENAI_API_KEY` reference, or Supabase secret key.

**Still to check on the live site:** magic-link sign-in at the deployed URL (requires the URL in Supabase's redirect list), a real OpenAI analysis, and saving, reopening, and deleting it.

## 7. Password sign-in (added after deployment)

- **Why:** magic-link emails are rate-limited on Supabase's free email service, which makes repeated sign-ins (for example during a demo) unreliable.
- **What changed:**
  - The sign-in page has a toggle between "Email me a link" and "Use a password".
  - A new Account page lets a signed-in student set a password (8+ characters, confirmed).
  - New students still create their account with an email link first.
- **Issue found and fixed:** the local server log showed magic links arriving at `/?code=...` instead of `/auth/callback`. Supabase does this when the callback URL isn't on its Redirect URLs allow-list, and the code was never exchanged, so the student wasn't signed in. The proxy now forwards `/?code=...` to `/auth/callback`.
- **Verified:**
  - `npm test` passes: 6 files, 63 tests, including 10 new tests for password sign-in and set-password. Lint, typecheck, and build also pass.
  - Against the real Supabase project on `localhost`, a made-up email and password returned Supabase's `invalid_credentials` error, shown as the friendly "Wrong email or password" message.
  - `/?code=...` redirects to `/auth/callback?code=...`.
- **Not verified by Claude:** setting a password and signing in with it on a real account, which requires the student's own session.

