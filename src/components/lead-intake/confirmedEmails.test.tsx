/** Skipping the code is decided in the open page. No server is asked whether an email was confirmed. */
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/hooks/useAuthReady", () => ({
  useAuthReady: () => ({ user: null, isAuthenticated: false, isReady: true }),
}));

import { forgetConfirmedEmails } from "./confirmedEmails";
import { useLeadIntakeForm } from "./useLeadIntakeForm";

const EMAIL = "jordan.rivera@example.com";
const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter>{children}</MemoryRouter>;
const form = () => renderHook(() => useLeadIntakeForm({ facilityIdOverride: "f1" }), { wrapper }).result;

async function enterCode(result: ReturnType<typeof form>, answer: unknown) {
  invoke.mockResolvedValue(answer);
  act(() => result.current.updateFormData({ email: EMAIL }));
  await act(async () => void (await result.current.verifyCode("123456")));
}
const skips = async (result: ReturnType<typeof form>, email: string) => {
  let answer = false;
  await act(async () => void (answer = await result.current.checkAndAutoVerifyEmail(email)));
  return answer;
};

beforeEach(() => {
  invoke.mockReset();
  forgetConfirmedEmails();
  localStorage.clear();
  sessionStorage.clear();
});

describe("a second inquiry in the same visit", () => {
  it("asks for a code the first time, without asking the server about the email", async () => {
    expect(await skips(form(), EMAIL)).toBe(false);
    expect(invoke).not.toHaveBeenCalled();
  });

  it("skips the code after this visitor entered the right one", async () => {
    await enterCode(form(), { data: { success: true, verified: true }, error: null });
    const second = form();
    expect(await skips(second, ` ${EMAIL.toUpperCase()} `)).toBe(true);
    expect(second.current.isEmailVerified).toBe(true);
    expect(await skips(form(), "someone.else@example.com")).toBe(false);
    expect(invoke.mock.calls.map((c) => c[0])).toEqual(["verify-code"]);
  });

  it("doesn't skip it after a wrong code", async () => {
    await enterCode(form(), { data: { error: "Invalid code" }, error: null });
    expect(await skips(form(), EMAIL)).toBe(false);
  });

  it("writes the email nowhere on the device", async () => {
    await enterCode(form(), { data: { success: true, verified: true }, error: null });
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain(EMAIL);
  });
});

describe("the server side", () => {
  it("has a retired check that reads nothing and answers 410", () => {
    const source = readFileSync("supabase/functions/check-email-verified/index.ts", "utf8");
    expect(source).toContain("status: 410");
    expect(source).not.toMatch(/createClient|req\.json/);
  });

  it("answers a signed-in person about their own email only, and visitors not at all", () => {
    const sql = readFileSync("supabase/migrations/20261224183000_scope_email_confirmation_answer.sql", "utf8");
    expect(sql).toContain("auth.role() IS DISTINCT FROM 'authenticated' OR LOWER(p_email) = LOWER(auth.jwt() ->> 'email')");
    expect(sql).toContain("REVOKE ALL ON FUNCTION public.is_email_verified(text) FROM PUBLIC, anon;");
  });
});
