import { beforeEach, describe, expect, it, vi } from "vitest";

/** Password sign-in and set-password actions, with Supabase auth and Next.js mocked. */
const mocks = vi.hoisted(() => {
  const auth = { signInWithPassword: vi.fn(), updateUser: vi.fn(), signInWithOtp: vi.fn(), signOut: vi.fn() };
  return {
    auth,
    createClient: vi.fn(async () => ({ auth })),
    requireUser: vi.fn(async () => ({ supabase: { auth }, user: { id: "u1", email: "student@andrew.cmu.edu" } })),
    redirect: vi.fn((url: string) => {
      throw Object.assign(new Error("NEXT_REDIRECT"), { url });
    }),
  };
});

vi.mock("@/lib/supabase/server", () => ({ createClient: mocks.createClient, requireUser: mocks.requireUser }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ origin: "http://localhost:3000" }) }));

const { signInWithPassword } = await import("@/app/auth/actions");
const { setPassword } = await import("@/app/(app)/account/actions");

const form = (values: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
};
const authError = (code: string, status = 400) => ({ code, status, message: code });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("signInWithPassword", () => {
  it("validates input before calling Supabase", async () => {
    expect(await signInWithPassword({}, form({ email: "not-an-email", password: "x" }))).toEqual({
      error: "Enter a valid email address.",
    });
    expect(await signInWithPassword({}, form({ email: "a@b.edu", password: "" }))).toEqual({ error: "Enter your password." });
    expect(mocks.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("signs in and goes to the dashboard", async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({ data: {}, error: null });
    await expect(signInWithPassword({}, form({ email: " student@andrew.cmu.edu ", password: "correct horse" }))).rejects.toMatchObject({
      url: "/dashboard",
    });
    expect(mocks.auth.signInWithPassword).toHaveBeenCalledWith({ email: "student@andrew.cmu.edu", password: "correct horse" });
  });

  it("explains wrong credentials, including for accounts that only used email links", async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({ data: {}, error: authError("invalid_credentials") });
    const state = await signInWithPassword({}, form({ email: "a@b.edu", password: "wrong" }));
    expect(state.error).toMatch(/Wrong email or password/);
    expect(state.error).toMatch(/set a password on your Account page/);
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("maps rate limits and unconfirmed emails to clear messages", async () => {
    mocks.auth.signInWithPassword.mockResolvedValue({ data: {}, error: authError("over_request_rate_limit", 429) });
    expect((await signInWithPassword({}, form({ email: "a@b.edu", password: "pw" }))).error).toMatch(/Too many attempts/);
    mocks.auth.signInWithPassword.mockResolvedValue({ data: {}, error: authError("email_not_confirmed") });
    expect((await signInWithPassword({}, form({ email: "a@b.edu", password: "pw" }))).error).toMatch(/Confirm your email/);
  });
});

describe("setPassword", () => {
  it("requires 8+ characters and matching confirmation before calling Supabase", async () => {
    expect(await setPassword({}, form({ password: "short", confirm: "short" }))).toEqual({
      status: "error",
      message: "Use at least 8 characters.",
    });
    expect(await setPassword({}, form({ password: "longenough1", confirm: "different1" }))).toEqual({
      status: "error",
      message: "The passwords don't match.",
    });
    expect(mocks.requireUser).not.toHaveBeenCalled();
  });

  it("saves the password for the signed-in user", async () => {
    mocks.auth.updateUser.mockResolvedValue({ data: {}, error: null });
    const state = await setPassword({}, form({ password: "longenough1", confirm: "longenough1" }));
    expect(state.status).toBe("saved");
    expect(mocks.auth.updateUser).toHaveBeenCalledWith({ password: "longenough1" });
  });

  it.each([
    ["same_password", /already your password/],
    ["weak_password", /too weak/],
    ["reauthentication_needed", /sign back in/],
    ["unexpected_failure", /Couldn't save/],
  ])("maps %s to a helpful message", async (code, message) => {
    mocks.auth.updateUser.mockResolvedValue({ data: {}, error: authError(code) });
    const state = await setPassword({}, form({ password: "longenough1", confirm: "longenough1" }));
    expect(state.status).toBe("error");
    expect(state.message).toMatch(message);
  });
});
