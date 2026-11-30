import Link from "next/link";

/** Shown for a deleted analysis, a mistyped link, or an analysis that belongs to someone else. */
export default function AnalysisNotFound() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h1 className="text-lg font-semibold text-slate-900">Analysis not found</h1>
      <p className="mt-2 text-sm text-slate-600">
        It may have been deleted, or the link is wrong. You can only open analyses saved to your own account.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/dashboard" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
          My analyses
        </Link>
        <Link
          href="/analyze"
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          New analysis
        </Link>
      </div>
    </div>
  );
}
