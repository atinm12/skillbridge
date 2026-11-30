import { describe, expect, it } from "vitest";
import { z } from "zod";
import { finalizeResult } from "@/lib/analyze";
import { AnalysisInput } from "@/lib/schema";
import { job, modelOutput, req, student } from "./fixtures";

/** First error message per field, the way the form and server action report them. */
function fieldErrors(data: unknown) {
  const parsed = AnalysisInput.safeParse(data);
  if (parsed.success) return {};
  return Object.fromEntries(
    Object.entries(z.flattenError(parsed.error).fieldErrors).map(([k, v]) => [k, (v as string[])[0]]),
  );
}

describe("incomplete student profiles", () => {
  it("requires coursework and skills with clear messages", () => {
    expect(fieldErrors({ ...student, ...job, coursework: "", skills: "" })).toEqual({
      coursework: "Coursework is required.",
      skills: "At least one skill is required.",
    });
  });

  it("treats whitespace-only fields as empty", () => {
    expect(fieldErrors({ ...student, ...job, skills: "   \n\t " })).toEqual({
      skills: "At least one skill is required.",
    });
  });

  it("gives friendly messages when fields are missing entirely (e.g. absent from the form data)", () => {
    expect(fieldErrors({ jobTitle: "Intern" })).toEqual({
      coursework: "Coursework is required.",
      skills: "At least one skill is required.",
      jobDescription: "Job description is required.",
    });
  });

  it("allows experience and company to be left out", () => {
    const parsed = AnalysisInput.parse({ ...student, ...job, experience: undefined, company: undefined });
    expect(parsed.experience).toBe("");
    expect(parsed.company).toBe("");
  });

  it("accepts very short but real entries like a single course or skill", () => {
    expect(fieldErrors({ ...job, coursework: "15-112", skills: "C" })).toEqual({});
  });

  it("rejects job descriptions that are too short or too long to analyze", () => {
    expect(fieldErrors({ ...student, ...job, jobDescription: "Python dev" }).jobDescription).toMatch(/too short/);
    expect(fieldErrors({ ...student, ...job, jobDescription: "x".repeat(15_001) }).jobDescription).toMatch(/under 15,000/);
  });

  it("trims surrounding whitespace before saving", () => {
    const parsed = AnalysisInput.parse({ ...student, ...job, jobTitle: "  Data Intern  " });
    expect(parsed.jobTitle).toBe("Data Intern");
  });

  it("with no experience section, skills claimed from experience become missing", () => {
    const thin = AnalysisInput.parse({ coursework: "15-112 Fundamentals of Programming", skills: "Python", experience: "", ...job });
    const result = finalizeResult(
      modelOutput({
        profileNote: "Your profile has no projects or work experience.",
        requirements: [
          req("Python", "developing", ["Python"]),
          req("REST APIs", "developing", ["built a Flask web app"]), // only in the full fixture's experience
          req("AWS", "missing"),
        ],
      }),
      thin,
      "test",
    );
    expect(result.requirements.map((r) => r.status)).toEqual(["developing", "missing", "missing"]);
    expect(result.matchScore).toBe(33);
    expect(result.profileNote).toMatch(/no projects/);
  });
});
