import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { DeleteAnalysisButton } from "@/components/delete-analysis-button";
import { ResultView } from "@/components/result-view";
import { AnalysisResult } from "@/lib/schema";
import { requireUser } from "@/lib/supabase/server";

export default async function AnalysisPage({ params }: PageProps<"/analyses/[id]">) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const { supabase } = await requireUser();

  // RLS ensures students can only load their own analyses; anyone else's id returns nothing.
  const { data } = await supabase
    .from("analyses")
    .select("id, job_title, company, match_score, created_at, result")
    .eq("id", id)
    .maybeSingle();

  if (!data) notFound();

  const result = AnalysisResult.safeParse(data.result);

  return (
    <div className="space-y-6">
      {result.success ? (
        <ResultView analysis={{ ...data, result: result.data }} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">{data.job_title}</h1>
          <p className="mt-2 text-sm text-slate-600">
            This analysis was saved in an older format and can&apos;t be displayed. Run it again to get updated results.
          </p>
          <Link
            href="/analyze"
            className="mt-5 inline-block rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            New analysis
          </Link>
        </div>
      )}
      <div className="flex justify-end border-t border-slate-200 pt-4">
        <DeleteAnalysisButton id={data.id} jobTitle={data.job_title} />
      </div>
    </div>
  );
}
