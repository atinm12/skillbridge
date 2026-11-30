"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { AnalysisInput, type AnalysisField } from "@/lib/schema";
import { AnalysisError, analyzeFit } from "@/lib/analyze";
import { requireUser } from "@/lib/supabase/server";

export type AnalyzeState = {
  error?: string;
  fieldErrors?: Partial<Record<AnalysisField, string>>;
};

export async function runAnalysis(_prev: AnalyzeState, formData: FormData): Promise<AnalyzeState> {
  const parsed = AnalysisInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: AnalyzeState["fieldErrors"] = {};
    for (const [k, msgs] of Object.entries(z.flattenError(parsed.error).fieldErrors)) {
      fieldErrors[k as AnalysisField] = msgs?.[0];
    }
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }
  const input = parsed.data;
  const { supabase, user } = await requireUser();

  const profile = {
    coursework: input.coursework,
    skills: input.skills,
    experience: input.experience,
  };

  const { error: profileError } = await supabase
    .from("profiles")
    .upsert({ user_id: user.id, ...profile, updated_at: new Date().toISOString() });
  if (profileError) {
    console.error("Saving profile failed:", profileError);
    return { error: "Couldn't save your profile. Check your connection and try again." };
  }

  let result;
  try {
    result = await analyzeFit(input);
  } catch (err) {
    if (err instanceof AnalysisError) return { error: err.message };
    console.error("Unexpected analysis error:", err);
    return { error: "Something went wrong while analyzing. Please try again." };
  }

  const { data, error } = await supabase
    .from("analyses")
    .insert({
      user_id: user.id,
      job_title: input.jobTitle,
      company: input.company || null,
      job_description: input.jobDescription,
      profile_snapshot: profile,
      match_score: result.matchScore,
      result,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Saving analysis failed:", error);
    return { error: "Couldn't save your analysis. Please try again." };
  }

  redirect(`/analyses/${data.id}`);
}
