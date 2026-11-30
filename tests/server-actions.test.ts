import { beforeEach, describe, expect, it, vi } from "vitest";
import { AnalysisError } from "@/lib/analyze";
import { input, job, modelOutput, student } from "./fixtures";

/**
 * Server actions for saving and deleting analyses, with Supabase, OpenAI, and Next.js mocked.
 * `redirect()` throws in Next.js; the mock does the same so control flow matches production.
 */
const mocks = vi.hoisted(() => ({
  analyzeFit: vi.fn(),
  requireUser: vi.fn(),
  revalidatePath: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  }),
}));

vi.mock("@/lib/analyze", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/analyze")>()),
  analyzeFit: mocks.analyzeFit,
}));
vi.mock("@/lib/supabase/server", () => ({ requireUser: mocks.requireUser }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const { runAnalysis } = await import("@/app/(app)/analyze/actions");
const { deleteAnalysis } = await import("@/app/(app)/analyses/actions");
const { finalizeResult } = await import("@/lib/analyze");

const USER = { id: "11111111-1111-4111-8111-111111111111" };
const ANALYSIS_ID = "22222222-2222-4222-8222-222222222222";

/** A tiny fake of the Supabase query builder that records calls and returns canned results. */
function fakeSupabase(results: { upsert?: object; insert?: object; delete?: object } = {}) {
  const calls: { table: string; op: string; payload?: unknown; filters: [string, unknown][] }[] = [];
  const from = (table: string) => {
    const call = { table, op: "", payload: undefined as unknown, filters: [] as [string, unknown][] };
    calls.push(call);
    const result = () => results[call.op as keyof typeof results] ?? { data: null, error: null };
    const builder = {
      upsert: (payload: unknown) => ((call.op = "upsert"), (call.payload = payload), Promise.resolve(result())),
      insert: (payload: unknown) => ((call.op = "insert"), (call.payload = payload), builder),
      delete: () => ((call.op = "delete"), builder),
      eq: (col: string, val: unknown) => (call.filters.push([col, val]), builder),
      select: () => builder,
      single: () => Promise.resolve(result()),
      then: (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(result()).then(resolve, reject),
    };
    return builder;
  };
  return { client: { from }, calls };
}

function form(values: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("runAnalysis (save an analysis)", () => {
  it("returns field errors and does nothing else when required fields are missing", async () => {
    const state = await runAnalysis({}, form({ ...job, coursework: "", skills: "" }));
    expect(state.fieldErrors).toEqual({ coursework: "Coursework is required.", skills: "At least one skill is required." });
    expect(mocks.requireUser).not.toHaveBeenCalled();
    expect(mocks.analyzeFit).not.toHaveBeenCalled();
  });

  it("saves the profile, runs the analysis, saves it, and opens the result", async () => {
    const db = fakeSupabase({ insert: { data: { id: ANALYSIS_ID }, error: null } });
    mocks.requireUser.mockResolvedValue({ supabase: db.client, user: USER });
    const result = finalizeResult(modelOutput(), input, "test");
    mocks.analyzeFit.mockResolvedValue(result);

    await expect(runAnalysis({}, form({ ...student, ...job, company: "" }))).rejects.toMatchObject({
      url: `/analyses/${ANALYSIS_ID}`,
    });

    expect(db.calls.map((c) => `${c.table}.${c.op}`)).toEqual(["profiles.upsert", "analyses.insert"]);
    expect(db.calls[0].payload).toMatchObject({ user_id: USER.id, coursework: student.coursework, skills: student.skills });
    expect(db.calls[1].payload).toMatchObject({
      user_id: USER.id,
      job_title: job.jobTitle,
      company: null, // empty company is stored as null
      job_description: job.jobDescription,
      profile_snapshot: { coursework: student.coursework, skills: student.skills, experience: student.experience },
      match_score: result.matchScore,
      result,
    });
  });

  it("shows the AI error and saves no analysis when the AI call fails", async () => {
    const db = fakeSupabase();
    mocks.requireUser.mockResolvedValue({ supabase: db.client, user: USER });
    mocks.analyzeFit.mockRejectedValue(new AnalysisError("The AI service is busy right now.", "rate_limit"));

    const state = await runAnalysis({}, form({ ...student, ...job }));
    expect(state).toEqual({ error: "The AI service is busy right now." });
    expect(db.calls.map((c) => c.op)).toEqual(["upsert"]);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("hides unexpected internal errors behind a generic message", async () => {
    mocks.requireUser.mockResolvedValue({ supabase: fakeSupabase().client, user: USER });
    mocks.analyzeFit.mockRejectedValue(new Error("secret stack trace"));
    const state = await runAnalysis({}, form({ ...student, ...job }));
    expect(state.error).toBe("Something went wrong while analyzing. Please try again.");
  });

  it("stops before calling the AI if the profile can't be saved", async () => {
    const db = fakeSupabase({ upsert: { error: { message: "network" } } });
    mocks.requireUser.mockResolvedValue({ supabase: db.client, user: USER });
    const state = await runAnalysis({}, form({ ...student, ...job }));
    expect(state.error).toMatch(/Couldn't save your profile/);
    expect(mocks.analyzeFit).not.toHaveBeenCalled();
  });

  it("reports a failure to save the finished analysis", async () => {
    const db = fakeSupabase({ insert: { data: null, error: { message: "violates check constraint" } } });
    mocks.requireUser.mockResolvedValue({ supabase: db.client, user: USER });
    mocks.analyzeFit.mockResolvedValue(finalizeResult(modelOutput(), input, "test"));
    const state = await runAnalysis({}, form({ ...student, ...job }));
    expect(state.error).toMatch(/Couldn't save your analysis/);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});

describe("deleteAnalysis", () => {
  it("rejects ids that aren't UUIDs without touching the database", async () => {
    expect(await deleteAnalysis({}, form({ id: "../../etc" }))).toEqual({ error: "That analysis couldn't be found." });
    expect(mocks.requireUser).not.toHaveBeenCalled();
  });

  it("deletes by id, refreshes the list, and returns to it", async () => {
    const db = fakeSupabase({ delete: { data: [{ id: ANALYSIS_ID }], error: null } });
    mocks.requireUser.mockResolvedValue({ supabase: db.client, user: USER });
    await expect(deleteAnalysis({}, form({ id: ANALYSIS_ID }))).rejects.toMatchObject({ url: "/dashboard" });
    expect(db.calls[0]).toMatchObject({ table: "analyses", op: "delete", filters: [["id", ANALYSIS_ID]] });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/dashboard");
  });

  it("says so when nothing was deleted (already gone, or another student's analysis blocked by RLS)", async () => {
    mocks.requireUser.mockResolvedValue({ supabase: fakeSupabase({ delete: { data: [], error: null } }).client, user: USER });
    expect(await deleteAnalysis({}, form({ id: ANALYSIS_ID }))).toEqual({ error: "That analysis was already deleted." });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("reports database errors", async () => {
    mocks.requireUser.mockResolvedValue({ supabase: fakeSupabase({ delete: { data: null, error: { message: "x" } } }).client, user: USER });
    expect((await deleteAnalysis({}, form({ id: ANALYSIS_ID }))).error).toMatch(/Couldn't delete/);
  });
});
