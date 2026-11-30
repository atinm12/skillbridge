import Link from "next/link";

export default function DashboardPage() {
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your analyses</h1>
          <p className="mt-1 text-slate-600">Compare your experience against a job posting.</p>
        </div>
        <Link
          href="/analyze"
          className="rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          New analysis
        </Link>
      </div>

      {/* Phase 5: list saved analyses here. */}
      <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <p className="font-medium text-slate-900">No analyses yet</p>
        <p className="mt-1 text-sm text-slate-600">Run your first analysis to see it here.</p>
      </div>
    </div>
  );
}
