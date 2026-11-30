import Link from "next/link";
import type { Requirement } from "@/lib/schema";
import { STATUS, STATUS_ORDER, countByStatus } from "@/lib/status";
import { DeleteAnalysisButton } from "./delete-analysis-button";

export type AnalysisSummary = {
  id: string;
  job_title: string;
  company: string | null;
  match_score: number;
  created_at: string;
  requirements: Requirement[] | null;
};

function scoreStatus(score: number) {
  return score >= 75 ? "strong" : score >= 50 ? "developing" : "missing";
}

export function AnalysisList({ analyses }: { analyses: AnalysisSummary[] }) {
  if (analyses.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="font-medium text-slate-900">No saved analyses yet</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">
          Paste a job description to see how your coursework and experience match. Every analysis is saved here.
        </p>
        <Link
          href="/analyze"
          className="mt-5 inline-block rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          Run your first analysis
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {analyses.map((a) => {
        const counts = Array.isArray(a.requirements) ? countByStatus(a.requirements) : null;
        const status = scoreStatus(a.match_score);
        const date = new Date(a.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        return (
          <li
            key={a.id}
            className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-300 sm:flex-row sm:items-center sm:p-5"
          >
            <Link href={`/analyses/${a.id}`} className="flex min-w-0 flex-1 items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-50 ring-1 ring-slate-200"
                style={{ boxShadow: `inset 0 -3px 0 ${STATUS[status].hex}` }}
              >
                <span className="text-lg font-bold leading-none tabular-nums text-slate-900">{a.match_score}%</span>
                <span className="mt-0.5 text-[10px] font-medium text-slate-500">match</span>
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{a.job_title}</p>
                <p className="truncate text-sm text-slate-500">
                  {a.company ? `${a.company} · ` : ""}
                  {date}
                </p>
                {counts && (
                  <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                    {STATUS_ORDER.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full" style={{ background: STATUS[s].hex }} />
                        {counts[s]} {STATUS[s].label.toLowerCase()}
                      </span>
                    ))}
                  </p>
                )}
              </div>
            </Link>
            <div className="flex items-center justify-end gap-1 border-t border-slate-100 pt-3 sm:border-0 sm:pt-0">
              <Link
                href={`/analyses/${a.id}`}
                className="rounded-lg px-3 py-1.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
              >
                View
              </Link>
              <DeleteAnalysisButton id={a.id} jobTitle={a.job_title} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
