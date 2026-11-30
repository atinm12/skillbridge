import Link from "next/link";
import { AnalysisList, type AnalysisSummary } from "@/components/analysis-list";
import { requireUser } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const { supabase } = await requireUser();

  // RLS limits this to the signed-in student's own analyses.
  const { data, error } = await supabase
    .from("analyses")
    .select("id, job_title, company, match_score, created_at, requirements:result->requirements")
    .order("created_at", { ascending: false })
    .limit(100)
    .overrideTypes<AnalysisSummary[], { merge: false }>();
  if (error) console.error("Loading analyses failed:", error);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">My analyses</h1>
          <p className="mt-1 text-slate-600">
            {data?.length
              ? `${data.length} saved ${data.length === 1 ? "analysis" : "analyses"}. Open one to review it again.`
              : "Your saved job comparisons will appear here."}
          </p>
        </div>
        <Link
          href="/analyze"
          className="rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          New analysis
        </Link>
      </div>

      <div className="mt-8">
        {error ? (
          <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            Couldn&apos;t load your saved analyses. Refresh the page to try again.
          </div>
        ) : (
          <AnalysisList analyses={data ?? []} />
        )}
      </div>
    </div>
  );
}
