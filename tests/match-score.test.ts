import { describe, expect, it } from "vitest";
import { finalizeResult } from "@/lib/analyze";
import { input, modelOutput, req } from "./fixtures";

/**
 * The match score is the share of extracted requirements where the profile shows evidence
 * (Strong or Developing). It is computed on the server, never taken from the model.
 */
describe("skill match score", () => {
  const score = (requirements: ReturnType<typeof req>[]) =>
    finalizeResult(modelOutput({ requirements }), input, "test").matchScore;

  it("counts strong and developing as evidence, missing as not", () => {
    // 2 strong + 1 developing out of 4
    expect(finalizeResult(modelOutput(), input, "test").matchScore).toBe(75);
  });

  it("is 100 when every requirement has evidence and 0 when none do", () => {
    expect(score([req("Python", "strong", ["Python"]), req("SQL", "developing", ["SQL"])])).toBe(100);
    expect(score([req("AWS", "missing"), req("Docker", "missing")])).toBe(0);
  });

  it("rounds to a whole percentage", () => {
    expect(score([req("Python", "strong", ["Python"]), req("SQL", "strong", ["SQL"]), req("AWS", "missing")])).toBe(67);
    expect(score([req("Python", "strong", ["Python"]), req("AWS", "missing"), req("Docker", "missing")])).toBe(33);
  });

  it("does not count skills whose evidence isn't really in the profile", () => {
    const result = finalizeResult(
      modelOutput({
        requirements: [req("Python", "strong", ["Python"]), req("AWS", "strong", ["deployed three services on AWS Lambda"])],
      }),
      input,
      "test",
    );
    expect(result.requirements.find((r) => r.skill === "AWS")?.status).toBe("missing");
    expect(result.matchScore).toBe(50);
  });

  it("removes duplicate skills before scoring so they can't inflate the score", () => {
    expect(
      score([req("Python", "strong", ["Python"]), req("python", "strong", ["Python"]), req(" PYTHON ", "strong", ["Python"]), req("AWS", "missing")]),
    ).toBe(50);
  });

  it("ignores a score the model might try to supply", () => {
    const output = { ...modelOutput({ requirements: [req("AWS", "missing")] }), matchScore: 99 };
    expect(finalizeResult(output, input, "test").matchScore).toBe(0);
  });
});
