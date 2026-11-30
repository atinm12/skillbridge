import { requireUser } from "@/lib/supabase/server";
import { AnalyzeForm } from "./analyze-form";

// The OpenAI call can take 15-60 seconds; allow the server action enough time when deployed.
export const maxDuration = 120;

export default async function AnalyzePage() {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("coursework, skills, experience")
    .eq("user_id", user.id)
    .maybeSingle();

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Check your fit for a job
        </h1>
        <p className="mt-1 text-slate-600">
          Tell us what you&apos;ve learned and paste a job posting. We&apos;ll show where you match,
          what&apos;s missing, and what to build next.
        </p>
      </div>
      <AnalyzeForm
        initialProfile={{
          coursework: profile?.coursework ?? "",
          skills: profile?.skills ?? "",
          experience: profile?.experience ?? "",
        }}
      />
    </div>
  );
}
