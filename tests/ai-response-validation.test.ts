import { describe, expect, it } from "vitest";
import { AnalysisError, finalizeResult } from "@/lib/analyze";
import { AnalysisResult, ModelOutput } from "@/lib/schema";
import { input, modelOutput, project, req } from "./fixtures";

describe("AI response schema", () => {
  it("accepts a well-formed model response", () => {
    expect(ModelOutput.safeParse(modelOutput()).success).toBe(true);
  });

  it("rejects responses with missing fields or invalid values", () => {
    expect(ModelOutput.safeParse({ ...modelOutput(), summary: undefined }).success).toBe(false);
    expect(ModelOutput.safeParse({ ...modelOutput(), requirements: [{ ...req("Python", "strong"), status: "expert" }] }).success).toBe(false);
    expect(ModelOutput.safeParse({ ...modelOutput(), requirements: [{ ...req("Python", "strong"), evidence: "Python" }] }).success).toBe(false);
    expect(ModelOutput.safeParse({ ...modelOutput(), projects: [{ ...project("X"), difficulty: "easy" }] }).success).toBe(false);
    expect(ModelOutput.safeParse("not json").success).toBe(false);
    expect(ModelOutput.safeParse(null).success).toBe(false);
  });

  it("stored results require a 0-100 integer score", () => {
    const result = finalizeResult(modelOutput(), input, "test");
    expect(AnalysisResult.safeParse(result).success).toBe(true);
    expect(AnalysisResult.safeParse({ ...result, matchScore: 101 }).success).toBe(false);
    expect(AnalysisResult.safeParse({ ...result, matchScore: 50.5 }).success).toBe(false);
  });
});

describe("finalizeResult enforces rules the model might break", () => {
  const evidenceFor = (skill: string, evidence: string[]) =>
    finalizeResult(modelOutput({ requirements: [req(skill, "strong", evidence)] }), input, "test").requirements[0];

  it("keeps quotes that appear in the profile, ignoring case, whitespace, and smart quotes", () => {
    expect(evidenceFor("SQL", ["WROTE   SQL\nqueries"]).evidence).toHaveLength(1);
    expect(evidenceFor("Collab", ["designed a Postgres schema ... with 4 teammates"]).status).toBe("strong");
    expect(evidenceFor("Python", ["“15-112 Fundamentals of Programming”"]).status).toBe("strong");
  });

  it("drops invented quotes and downgrades the skill to missing with an explanation", () => {
    const r = evidenceFor("AWS", ["deployed services on AWS", "used Docker daily"]);
    expect(r.status).toBe("missing");
    expect(r.evidence).toEqual([]);
    expect(r.explanation).toMatch(/couldn't find text in your profile/);
  });

  it("treats a quote with '...' as grounded only if every piece is in the profile", () => {
    expect(evidenceFor("Testing", ["wrote SQL queries ... with pytest"]).status).toBe("missing");
  });

  it("matches one-letter skills like C and R as whole words only", () => {
    expect(evidenceFor("C", ["C"]).status).toBe("strong");
    expect(evidenceFor("R", ["R"]).status).toBe("strong");
    // "q" appears inside "SQL" and "queries", but never as its own word, so it must not count.
    expect(evidenceFor("Q", ["Q"]).status).toBe("missing");
  });

  it("removes duplicate quotes and clears evidence on missing skills", () => {
    expect(evidenceFor("SQL", ["wrote SQL queries", "wrote SQL queries "]).evidence).toEqual(["wrote SQL queries"]);
    const missing = finalizeResult(modelOutput({ requirements: [req("Docker", "missing", ["Python"])] }), input, "test");
    expect(missing.requirements[0].evidence).toEqual([]);
  });

  it("trims extra projects to exactly three", () => {
    const result = finalizeResult(modelOutput({ projects: ["A", "B", "C", "D", "E"].map((t) => project(t)) }), input, "test");
    expect(result.projects.map((p) => p.title)).toEqual(["A", "B", "C"]);
  });

  it("rejects responses with fewer than three projects", () => {
    expect(() => finalizeResult(modelOutput({ projects: [project("A"), project("B")] }), input, "test")).toThrow(
      expect.objectContaining({ code: "invalid_response" }),
    );
  });

  it("rejects responses with no requirements", () => {
    try {
      finalizeResult(modelOutput({ requirements: [] }), input, "test");
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(AnalysisError);
      expect((err as AnalysisError).code).toBe("no_requirements");
      expect((err as AnalysisError).message).toMatch(/full posting/);
    }
  });
});
