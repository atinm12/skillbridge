import { z } from "zod";

/** Form input limits, shared by client-side and server-side validation. */
export const LIMITS = {
  coursework: { min: 3, max: 4000 },
  skills: { min: 2, max: 3000 },
  experience: { min: 0, max: 6000 },
  jobTitle: { min: 2, max: 120 },
  company: { min: 0, max: 120 },
  jobDescription: { min: 100, max: 15000 },
} as const;

const text = (label: string, { min, max }: { min: number; max: number }) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be under ${max.toLocaleString()} characters.`)
    .refine((v) => v.length > 0, `${label} is required.`)
    .refine((v) => v.length >= min, `${label} looks too short. Add at least ${min} characters.`);

export const AnalysisInput = z.object({
  coursework: text("Coursework", LIMITS.coursework),
  skills: text("At least one skill", LIMITS.skills),
  experience: z.string().trim().max(LIMITS.experience.max, "Experience is too long."),
  jobTitle: text("Job title", LIMITS.jobTitle),
  company: z.string().trim().max(LIMITS.company.max, "Company name is too long."),
  jobDescription: text("Job description", LIMITS.jobDescription),
});
export type AnalysisInput = z.infer<typeof AnalysisInput>;
export type AnalysisField = keyof AnalysisInput;

/** Shape the AI must return (Phase 2 passes this to OpenAI structured outputs). */
export const AnalysisResult = z.object({
  jobTitle: z.string(),
  matchScore: z.number().int().min(0).max(100),
  summary: z.string(),
  strongMatches: z.array(z.object({ skill: z.string(), evidence: z.string() })),
  partialMatches: z.array(z.object({ skill: z.string(), evidence: z.string(), gap: z.string() })),
  missingSkills: z.array(
    z.object({
      skill: z.string(),
      importance: z.enum(["high", "medium", "low"]),
      why: z.string(),
    }),
  ),
  projects: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        skillsAddressed: z.array(z.string()),
        steps: z.array(z.string()),
        estimatedTime: z.string(),
        difficulty: z.enum(["beginner", "intermediate", "advanced"]),
      }),
    )
    .length(3),
});
export type AnalysisResult = z.infer<typeof AnalysisResult>;

/** A saved row from the `analyses` table. */
export type SavedAnalysis = {
  id: string;
  job_title: string;
  company: string | null;
  match_score: number;
  created_at: string;
  /** `placeholder` is set while results are sample data (before the OpenAI step is wired up). */
  result: AnalysisResult & { placeholder?: boolean };
};
