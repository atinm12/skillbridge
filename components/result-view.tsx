import Link from "next/link";
import type { AnalysisResult, Requirement, RequirementStatus, SavedAnalysis } from "@/lib/schema";
import { STATUS, STATUS_ORDER, countByStatus } from "@/lib/status";
import { SkillBreakdownChart } from "./skill-breakdown-chart";

function scoreLevel(score: number): { label: string; status: RequirementStatus } {
  if (score >= 75) return { label: "Strong match", status: "strong" };
  if (score >= 50) return { label: "Partial match", status: "developing" };
  return { label: "Early stage", status: "missing" };
}

const DIFFICULTY = {
  beginner: "bg-slate-100 text-slate-700 ring-slate-200",
  intermediate: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  advanced: "bg-violet-50 text-violet-700 ring-violet-200",
} as const;

export function ResultView({ analysis }: { analysis: SavedAnalysis }) {
  const r = analysis.result;
  const date = new Date(analysis.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard" className="text-sm font-medium text-slate-500 hover:text-slate-900">
          ← All analyses
        </Link>
        <AnalyzeAnotherButton />
      </div>

      <Overview result={r} title={analysis.job_title} company={analysis.company} date={date} />

      {r.profileNote && (
        <div className="flex gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
          <span aria-hidden className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white">
            i
          </span>
          <div>
            <p className="font-semibold">Your profile may be missing details</p>
            <p className="mt-0.5">{r.profileNote}</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-3">
          <h2 className="font-semibold text-slate-900">Skill breakdown</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {r.requirements.length} requirements from the job, by priority. Hover or tap a bar to see the skills.
          </p>
          <div className="mt-5">
            <SkillBreakdownChart requirements={r.requirements} />
          </div>
        </section>
        <TopGaps requirements={r.requirements} />
      </div>

      <Assessment result={r} />
      <Projects result={r} />

      <section className="flex flex-col items-start gap-4 rounded-2xl bg-indigo-600 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">Compare yourself to another role</h2>
          <p className="mt-0.5 text-sm text-indigo-100">
            Your profile is saved, so you only need to paste a new job description.
          </p>
        </div>
        <Link
          href="/analyze"
          className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
        >
          Analyze another job
        </Link>
      </section>
    </div>
  );
}

function AnalyzeAnotherButton() {
  return (
    <Link
      href="/analyze"
      className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
    >
      Analyze another job
    </Link>
  );
}

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}>
      {children}
    </span>
  );
}

/** Status is never color alone: icon + label, colored mark beside ink text. */
function StatusChip({ status, label }: { status: RequirementStatus; label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
      <StatusIcon status={status} />
      {label ?? STATUS[status].label}
    </span>
  );
}

function StatusIcon({ status }: { status: RequirementStatus }) {
  return (
    <span
      aria-hidden
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold leading-none ${STATUS[status].iconClass}`}
    >
      {STATUS[status].icon}
    </span>
  );
}

function ScoreRing({ score }: { score: number }) {
  const level = scoreLevel(score);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative h-40 w-40 shrink-0" role="img" aria-label={`Skill match ${score} percent`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="11" className="stroke-slate-100" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="11"
          strokeLinecap="round"
          stroke={STATUS[level.status].hex}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-5xl font-bold tabular-nums tracking-tight text-slate-900">
          {score}
          <span className="text-2xl text-slate-500">%</span>
        </span>
        <span className="text-xs font-medium text-slate-500">skill match</span>
      </div>
    </div>
  );
}

function Meter({ label, covered, total }: { label: string; covered: number; total: number }) {
  if (total === 0) return null;
  const pct = Math.round((covered / total) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="tabular-nums text-slate-500">
          <span className="font-semibold text-slate-900">{covered}</span> of {total}
        </span>
      </div>
      <div
        className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-indigo-100"
        role="progressbar"
        aria-label={label}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-indigo-600" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Overview({ result, title, company, date }: { result: AnalysisResult; title: string; company: string | null; date: string }) {
  const level = scoreLevel(result.matchScore);
  const covered = (reqs: Requirement[]) => reqs.filter((r) => r.status !== "missing").length;
  const required = result.requirements.filter((r) => r.importance === "required");
  const preferred = result.requirements.filter((r) => r.importance === "preferred");
  const total = result.requirements.length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:text-left">
        <ScoreRing score={result.matchScore} />
        <div className="min-w-0 flex-1">
          <Badge className="bg-white text-slate-700 ring-slate-200">
            <StatusIcon status={level.status} />
            {level.label}
          </Badge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {company ? `${company} · ` : ""}
            {date}
          </p>
          <p className="mt-4 leading-relaxed text-slate-700">{result.summary}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
        <Meter label="Required skills with evidence" covered={covered(required)} total={required.length} />
        <Meter label="Preferred skills with evidence" covered={covered(preferred)} total={preferred.length} />
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Your score is the share of the {total} requirements in this posting where your profile shows evidence (Strong or
        Developing). It measures skill coverage, not your chance of being hired.
      </p>
    </section>
  );
}

function TopGaps({ requirements }: { requirements: Requirement[] }) {
  const rank = (r: Requirement) => (r.importance === "required" ? 0 : 2) + (r.status === "missing" ? 0 : 1);
  const gaps = requirements.filter((r) => r.status !== "strong").sort((a, b) => rank(a) - rank(b)).slice(0, 5);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
      <h2 className="font-semibold text-slate-900">Biggest gaps</h2>
      <p className="mt-0.5 text-sm text-slate-500">Where to focus first</p>
      {gaps.length === 0 ? (
        <p className="mt-5 text-sm text-slate-600">
          No gaps found. Your profile shows strong evidence for every requirement in this posting.
        </p>
      ) : (
        <ol className="mt-4 divide-y divide-slate-100">
          {gaps.map((g) => (
            <li key={g.skill} className="flex items-start justify-between gap-3 py-2.5">
              <span className="min-w-0 text-sm font-medium leading-snug text-slate-900">{g.skill}</span>
              <span className="flex shrink-0 items-center gap-3">
                <span className="text-xs text-slate-500">{g.importance === "required" ? "Required" : "Preferred"}</span>
                <StatusChip status={g.status} />
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Assessment({ result }: { result: AnalysisResult }) {
  const counts = countByStatus(result.requirements);
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-semibold text-slate-900">Skill-by-skill assessment</h2>
      <p className="mt-0.5 text-sm text-slate-500">
        Why each requirement got its rating, with the evidence from your profile
      </p>

      <div className="mt-6 space-y-8">
        {STATUS_ORDER.map((status) => {
          const items = result.requirements
            .filter((r) => r.status === status)
            .sort((a, b) => Number(b.importance === "required") - Number(a.importance === "required"));
          if (items.length === 0) return null;
          return (
            <div key={status}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <StatusIcon status={status} />
                  {STATUS[status].label}
                  <span className="font-normal text-slate-400">{counts[status]}</span>
                </h3>
                <p className="text-xs text-slate-500">{STATUS[status].description}</p>
              </div>
              <ul className="mt-3 grid gap-3 lg:grid-cols-2">
                {items.map((req) => (
                  <RequirementItem key={req.skill} req={req} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function RequirementItem({ req }: { req: Requirement }) {
  return (
    <li className="rounded-xl border border-slate-200 p-4" style={{ borderLeft: `3px solid ${STATUS[req.status].hex}` }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-slate-900">{req.skill}</p>
        <Badge
          className={
            req.importance === "required" ? "bg-slate-900 text-white ring-slate-900" : "bg-slate-100 text-slate-600 ring-slate-200"
          }
        >
          {req.importance === "required" ? "Required" : "Preferred"}
        </Badge>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{req.explanation}</p>
      {req.evidence.length > 0 ? (
        <div className="mt-3 space-y-1.5 rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">From your profile</p>
          {req.evidence.map((q, i) => (
            <blockquote key={i} className="text-sm text-slate-700">
              &ldquo;{q}&rdquo;
            </blockquote>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-xs text-slate-500">No evidence found in your profile.</p>
      )}
    </li>
  );
}

function Projects({ result }: { result: AnalysisResult }) {
  const statusOf = new Map(result.requirements.map((r) => [r.skill.toLowerCase(), r.status]));
  return (
    <section>
      <h2 className="text-lg font-semibold text-slate-900">Recommended next steps</h2>
      <p className="mt-0.5 text-sm text-slate-500">Three concrete ways to close your most important gaps for this role</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {result.projects.map((p, i) => (
          <article key={i} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                {i + 1} · {p.kind === "learning" ? "Learning" : "Project"}
              </span>
              <Badge className={DIFFICULTY[p.difficulty]}>{p.difficulty}</Badge>
            </div>
            <h3 className="mt-2 font-semibold leading-snug text-slate-900">{p.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{p.description}</p>

            <div className="mt-4">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Closes</p>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1.5">
                {p.skillsAddressed.map((s, j) => {
                  const status = statusOf.get(s.toLowerCase());
                  return status ? (
                    <StatusChip key={`${s}-${j}`} status={status} label={s} />
                  ) : (
                    <span key={`${s}-${j}`} className="text-xs font-medium text-slate-700">
                      {s}
                    </span>
                  );
                })}
              </div>
            </div>

            <ol className="mt-4 flex-1 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
              {p.steps.map((step, j) => (
                <li key={j} className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold text-indigo-700">
                    {j + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <div className="mt-4 rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">
              <span className="font-semibold">You&apos;ll have: </span>
              {p.deliverable}
            </div>
            <p className="mt-3 text-xs font-medium text-slate-500">Estimated time: {p.estimatedTime}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
