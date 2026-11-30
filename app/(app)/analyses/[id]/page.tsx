import { notFound } from "next/navigation";
import { ResultView } from "@/components/result-view";
import type { SavedAnalysis } from "@/lib/schema";
import { requireUser } from "@/lib/supabase/server";

export default async function AnalysisPage({ params }: PageProps<"/analyses/[id]">) {
  const { id } = await params;
  const { supabase } = await requireUser();

  // RLS ensures students can only load their own analyses.
  const { data } = await supabase
    .from("analyses")
    .select("id, job_title, company, match_score, created_at, result")
    .eq("id", id)
    .maybeSingle<SavedAnalysis>();

  if (!data) notFound();
  return <ResultView analysis={data} />;
}
