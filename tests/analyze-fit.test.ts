import OpenAI from "openai";
import { LengthFinishReasonError } from "openai/error";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeFit } from "@/lib/analyze";
import { input, modelOutput } from "./fixtures";

// Replace the OpenAI client's network call; keep the real error classes so `instanceof` checks are exercised.
const parse = vi.hoisted(() => vi.fn());
vi.mock("openai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("openai")>();
  class MockOpenAI extends actual.default {
    constructor(opts: ConstructorParameters<typeof actual.default>[0]) {
      super(opts);
      Object.defineProperty(this, "responses", { value: { parse } });
    }
  }
  return { ...actual, default: MockOpenAI, OpenAI: MockOpenAI };
});

/** Shape of a successful `responses.parse` result. */
function okResponse(parsed: unknown = modelOutput()) {
  return {
    status: "completed",
    output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(parsed) }] }],
    output_parsed: parsed,
    output_text: JSON.stringify(parsed),
  };
}

async function expectError(code: string, message: RegExp) {
  await expect(analyzeFit(input)).rejects.toMatchObject({ code, message: expect.stringMatching(message) });
}

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "sk-test-not-real");
  vi.stubEnv("OPENAI_MODEL", "");
  vi.spyOn(console, "error").mockImplementation(() => {});
  parse.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

describe("analyzeFit success", () => {
  it("sends the profile and job to OpenAI with a strict schema and returns a scored result", async () => {
    parse.mockResolvedValue(okResponse());
    const result = await analyzeFit(input);

    expect(result.matchScore).toBe(75);
    expect(result.projects).toHaveLength(3);
    expect(result.model).toBe("gpt-5.4-mini");

    const request = parse.mock.calls[0][0];
    expect(request.model).toBe("gpt-5.4-mini");
    expect(request.text.format).toMatchObject({ type: "json_schema", strict: true, name: "skill_gap_analysis" });
    expect(request.input).toContain(input.jobDescription);
    expect(request.input).toContain("<student_profile>");
    expect(request.instructions).toMatch(/Never invent/);
  });

  it("uses OPENAI_MODEL when set", async () => {
    vi.stubEnv("OPENAI_MODEL", "gpt-4.1-mini");
    parse.mockResolvedValue(okResponse());
    await analyzeFit(input);
    expect(parse.mock.calls[0][0].model).toBe("gpt-4.1-mini");
    expect(parse.mock.calls[0][0].reasoning).toBeUndefined(); // non-reasoning model
  });
});

describe("analyzeFit configuration and API failures", () => {
  it("fails clearly without calling OpenAI when the API key is missing", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    await expectError("config", /isn't configured/);
    expect(parse).not.toHaveBeenCalled();
  });

  it.each([
    ["invalid API key", new OpenAI.AuthenticationError(401, { message: "bad key" }, "bad key", new Headers()), "config", /invalid API key/],
    ["rate limit", new OpenAI.RateLimitError(429, { message: "slow down" }, "slow down", new Headers()), "rate_limit", /busy/],
    ["no credits", new OpenAI.RateLimitError(429, { code: "insufficient_quota" }, "quota", new Headers()), "config", /out of credits/],
    ["unknown model", new OpenAI.NotFoundError(404, { message: "no model" }, "no model", new Headers()), "config", /OPENAI_MODEL/],
    ["server error", new OpenAI.InternalServerError(500, { message: "boom" }, "boom", new Headers()), "unavailable", /having problems/],
    ["timeout", new OpenAI.APIConnectionTimeoutError(), "unavailable", /took too long/],
    ["network down", new OpenAI.APIConnectionError({ message: "ECONNRESET" }), "unavailable", /couldn't reach/],
  ])("maps %s to a student-friendly error", async (_name, error, code, message) => {
    parse.mockRejectedValue(error);
    await expectError(code as string, message as RegExp);
  });
});

describe("analyzeFit malformed or unusable responses", () => {
  it("treats malformed JSON from the SDK parser as an invalid response, not a network error", async () => {
    parse.mockRejectedValue(new SyntaxError("Unexpected end of JSON input"));
    await expectError("invalid_response", /unexpected response/);
  });

  it("treats a cut-off response as an invalid response", async () => {
    parse.mockRejectedValue(new LengthFinishReasonError());
    await expectError("invalid_response", /cut off/);
  });

  it("rejects a response marked incomplete", async () => {
    parse.mockResolvedValue({ ...okResponse(), status: "incomplete", incomplete_details: { reason: "max_output_tokens" } });
    await expectError("invalid_response", /cut off/);
  });

  it("reports a refusal", async () => {
    parse.mockResolvedValue({
      status: "completed",
      output: [{ type: "message", content: [{ type: "refusal", refusal: "I can't help with that." }] }],
      output_parsed: null,
      output_text: "",
    });
    await expectError("refused", /declined/);
  });

  it.each([
    ["no parsed output", null],
    ["wrong shape", { summary: "hi", requirements: "lots" }],
    ["invalid enum", { ...modelOutput(), requirements: [{ ...modelOutput().requirements[0], status: "great" }] }],
  ])("rejects %s", async (_name, parsed) => {
    parse.mockResolvedValue(okResponse(parsed));
    await expectError("invalid_response", /unexpected response/);
  });

  it("rejects a valid-looking response with too few projects", async () => {
    parse.mockResolvedValue(okResponse(modelOutput({ projects: modelOutput().projects.slice(0, 1) })));
    await expectError("invalid_response", /incomplete response/);
  });
});
