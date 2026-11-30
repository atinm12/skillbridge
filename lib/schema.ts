import { z } from "zod";

/** Form input limits, shared by client-side and server-side validation. */
export const LIMITS = {
  coursework: { min: 3, max: 4000 },
  skills: { min: 1, max: 3000 },
  experience: { min: 0, max: 6000 },
  jobTitle: { min: 2, max: 120 },
  company: { min: 0, max: 120 },
  jobDescription: { min: 100, max: 15000 },
} as const;

/** Treat a missing field (undefined/null, e.g. absent from FormData) as an empty string. */
const orEmpty = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v == null ? "" : v), schema);

const text = (label: string, { min, max }: { min: number; max: number }) =>
  orEmpty(
    z
      .string()
    .trim()
      .max(max, `${label} must be under ${max.toLocaleString()} characters.`)
      .refine((v) => v.length > 0, `${label} is required.`)
      .refine((v) => v.length >= min, `${label} looks too short. Add at least ${min} characters.`),
  );

export const AnalysisInput = z.object({
  coursework: text("Coursework", LIMITS.coursework),
  skills: text("At least one skill", LIMITS.skills),
  experience: orEmpty(z.string().trim().max(LIMITS.experience.max, "Experience is too long.")),
  jobTitle: text("Job title", LIMITS.jobTitle),
  company: orEmpty(z.string().trim().max(LIMITS.company.max, "Company name is too long.")),
  jobDescription: text("Job description", LIMITS.jobDescription),
});
export type AnalysisInput = z.output<typeof AnalysisInput>;
export type AnalysisField = keyof AnalysisInput;

/**
 * What the model must return. Passed to OpenAI structured outputs, so every field is required
 * (use `.nullable()` for optional values) and the descriptions double as instructions.
 */
export const ModelRequirement = z.object({
  skill: z.string().describe("Short name of the skill or qualification, e.g. 'Python' or 'Team collaboration'."),
  category: z.enum(["technical", "professional", "qualification"]),
  importance: z
    .enum(["required", "preferred"])
    .describe("'required' if the posting lists it as a requirement or core duty, otherwise 'preferred'."),
  status: z.enum(["strong", "developing", "missing"]),
  explanation: z.string().describe("One or two sentences explaining the classification."),
  evidence: z
    .array(z.string())
    .describe(
      "Short exact quotes copied verbatim from the student's profile that support this skill. Empty array if there is none.",
    ),
});

export const ModelProject = z.object({
  title: z.string(),
  kind: z.enum(["project", "learning"]).describe("'project' to build something, 'learning' for a course, certification, or structured study."),
  description: z.string().describe("2-3 sentences: what to build or do, using the job's tech stack and domain, and why it matters for this role."),
  deliverable: z
    .string()
    .describe("The concrete thing the student will have at the end, e.g. 'A public GitHub repo with a deployed API and test badge you can link on your resume'."),
  skillsAddressed: z.array(z.string()).describe("Names of the requirements this closes, matching `skill` values."),
  steps: z.array(z.string()).describe("3 to 5 concrete, actionable steps naming specific tools or tasks."),
  estimatedTime: z.string().describe("Realistic time for a busy student, e.g. '2 weekends'."),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
});

export const ModelOutput = z.object({
  summary: z.string().describe("2-3 sentences on overall fit, strongest areas, and the most important gaps."),
  profileNote: z
    .string()
    .nullable()
    .describe("If the profile is too thin or vague to judge some skills, say what is missing. Otherwise null."),
  requirements: z.array(ModelRequirement),
  projects: z.array(ModelProject).describe("Exactly 3 recommendations."),
});
export type ModelOutput = z.infer<typeof ModelOutput>;

/** What we store in `analyses.result` and render. `matchScore` is computed on the server, not by the model. */
export const AnalysisResult = ModelOutput.extend({
  matchScore: z.number().int().min(0).max(100),
  model: z.string(),
});
export type AnalysisResult = z.infer<typeof AnalysisResult>;
export type Requirement = AnalysisResult["requirements"][number];
export type RequirementStatus = Requirement["status"];

/** A saved row from the `analyses` table. */
export type SavedAnalysis = {
  id: string;
  job_title: string;
  company: string | null;
  match_score: number;
  created_at: string;
  result: AnalysisResult;
};
