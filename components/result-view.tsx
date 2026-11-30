import Link from "next/link";
import type { SavedAnalysis } from "@/lib/schema";

type Result = SavedAnalysis["result"];

function fitLevel(score: number) {
  if (score >= 75) return { label: "Strong fit", color: "text-emerald-600", ring: "stroke-emerald-500", bg: "bg-emerald-50 text-emerald-700 ring-emerald-200" };
  if (score >= 50) return { label: "Moderate fit", color: "text-amber-600", ring: "stroke-amber-500", bg: "bg-amber-50 text-amber-700 ring-amber-200" };
  return { label: "Developing fit", color: "text-rose-600", ring: "stroke-rose-500", bg: "bg-rose-50 text-rose-700 ring-rose-200" };
}

const IMPORTANCE = {
  high: { label: "High priority", cls: "bg-rose-50 text-rose-700 ring-rose-200" },
  medium: { label: "Medium", cls: "bg-amber-50 text-amber-700 ring-amber-200" },
  low: { label: "Nice to have", cls: "bg-slate-100 text-slate-600 ring-slate-200" },
} as const;

const DIFFICULTY = {
  beginner: "bg-emerald-50 text-emerald-700 ring-emerald-200",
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
        <Link
          href="/analyze"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          Analyze another job
        </Link>
      </div>

      {r.placeholder && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">Sample results.</span> AI analysis isn&apos;t connected yet,
          so this shows example data. Your inputs were saved.
        </div>
      )}

      <Overview result={r} title={analysis.job_title} company={analysis.company} date={date} />
      <SkillBreakdown result={r} />

      <div className="grid gap-6 lg:grid-cols-2">
        <MatchedSkills result={r} />
        <MissingSkills result={r} />
      </div>

      <Projects result={r} />
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-semibold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Badge({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}>
      {children}
    </span>
  );
}

function ScoreRing({ score }: { score: number }) {
  const fit = fitLevel(score);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" strokeWidth="10" className="stroke-slate-100" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          className={fit.ring}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - score / 100)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-4xl font-bold tabular-nums ${fit.color}`}>{score}</span>
        <span className="text-xs font-medium text-slate-500">match score</span>
      </div>
    </div>
  );
}

function Overview({ result, title, company, date }: { result: Result; title: string; company: string | null; date: string }) {
  const fit = fitLevel(result.matchScore);
  return (
    <section className="flex flex-col items-center gap-6 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:flex-row sm:items-start sm:p-8 sm:text-left">
      <ScoreRing score={result.matchScore} />
      <div className="min-w-0 flex-1">
        <Badge className={fit.bg}>{fit.label}</Badge>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {company ? `${company} · ` : ""}
          {date}
        </p>
        <p className="mt-4 leading-relaxed text-slate-700">{result.summary}</p>
      </div>
    </section>
  );
}

function SkillBreakdown({ result }: { result: Result }) {
  const groups = [
    { label: "Strong match", count: result.strongMatches.length, bar: "bg-emerald-500", dot: "bg-emerald-500" },
    { label: "Partial match", count: result.partialMatches.length, bar: "bg-amber-400", dot: "bg-amber-400" },
    { label: "Missing", count: result.missingSkills.length, bar: "bg-rose-400", dot: "bg-rose-400" },
  ];
  const total = groups.reduce((n, g) => n + g.count, 0) || 1;

  return (
    <Card title="Skill breakdown" subtitle={`${total} skills identified in this job description`}>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
        {groups.map((g) =>
          g.count ? (
            <div key={g.label} className={g.bar} style={{ width: `${(g.count / total) * 100}%` }} />
          ) : null,
        )}
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-3">
        {groups.map((g) => (
          <div key={g.label} className="rounded-xl bg-slate-50 p-3 sm:p-4">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500 sm:text-sm">
              <span className={`h-2 w-2 rounded-full ${g.dot}`} />
              {g.label}
            </dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{g.count}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function MatchedSkills({ result }: { result: Result }) {
  return (
    <Card title="Where you match" subtitle="Evidence pulled from your profile">
      <ul className="space-y-4">
        {result.strongMatches.map((m) => (
          <li key={m.skill} className="flex gap-3">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
            <div>
              <p className="font-medium text-slate-900">{m.skill}</p>
              <p className="mt-0.5 text-sm text-slate-600">{m.evidence}</p>
            </div>
          </li>
        ))}
        {result.partialMatches.map((m) => (
          <li key={m.skill} className="flex gap-3">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
            <div>
              <p className="font-medium text-slate-900">
                {m.skill} <span className="text-xs font-normal text-amber-700">partial</span>
              </p>
              <p className="mt-0.5 text-sm text-slate-600">{m.evidence}</p>
              <p className="mt-1 text-sm text-amber-800">
                <span className="font-medium">Gap:</span> {m.gap}
              </p>
            </div>
          </li>
        ))}
        {result.strongMatches.length + result.partialMatches.length === 0 && (
          <li className="text-sm text-slate-500">No direct matches found yet.</li>
        )}
      </ul>
    </Card>
  );
}

function MissingSkills({ result }: { result: Result }) {
  const order = { high: 0, medium: 1, low: 2 };
  const skills = [...result.missingSkills].sort((a, b) => order[a.importance] - order[b.importance]);
  return (
    <Card title="Skills to build" subtitle="Required by the job but not in your profile">
      <ul className="space-y-4">
        {skills.map((s) => (
          <li key={s.skill}>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium text-slate-900">{s.skill}</p>
              <Badge className={IMPORTANCE[s.importance].cls}>{IMPORTANCE[s.importance].label}</Badge>
            </div>
            <p className="mt-0.5 text-sm text-slate-600">{s.why}</p>
          </li>
        ))}
        {skills.length === 0 && (
          <li className="text-sm text-slate-500">No missing skills. You cover everything listed.</li>
        )}
      </ul>
    </Card>
  );
}

function Projects({ result }: { result: Result }) {
  return (
    <section>
      <h2 className="text-lg font-semibold text-slate-900">Recommended projects</h2>
      <p className="mt-0.5 text-sm text-slate-500">Three projects that close your most important gaps</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {result.projects.map((p, i) => (
          <article key={p.title} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Project {i + 1}</span>
              <Badge className={DIFFICULTY[p.difficulty]}>{p.difficulty}</Badge>
            </div>
            <h3 className="mt-2 font-semibold leading-snug text-slate-900">{p.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{p.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {p.skillsAddressed.map((s) => (
                <Badge key={s} className="bg-slate-100 text-slate-700 ring-slate-200">
                  {s}
                </Badge>
              ))}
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
            <p className="mt-4 text-xs font-medium text-slate-500">⏱ {p.estimatedTime}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
