import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isOwnSender } from "../../supabase/functions/resend-webhook/own-sender";

const source = readFileSync("supabase/functions/resend-webhook/index.ts", "utf8");

describe("resend webhook", () => {
  it.each([
    "RehabLookup <noreply@rehablookup.com>",
    "support@rehablookup.com",
    "RehabRegistry <hello@mail.RehabRegistry.com>",
    undefined,
    "",
  ])("keeps our own mail: %s", (from) => expect(isOwnSender(from)).toBe(true));

  it.each([
    "Other Business <bookings@mail.other-business.example>",
    "someone@notrehablookup.com",
    "someone@rehablookup.com.example",
    "\"noreply@rehablookup.com\" <someone@other-business.example>",
  ])("leaves out other businesses' mail: %s", (from) => expect(isOwnSender(from)).toBe(false));

  it("checks the signature first, then the sender, before anything is logged or stored", () => {
    const signature = source.indexOf("if (!sigCheck.ok)");
    const sender = source.indexOf("if (!isOwnSender(payload.data?.from))");
    expect(signature).toBeGreaterThan(0);
    expect(sender).toBeGreaterThan(signature);
    expect(source.indexOf('logStep("Payload parsed"')).toBeGreaterThan(sender);
    expect(source.indexOf(".insert(")).toBeGreaterThan(sender);
    expect(source.indexOf(".upsert(")).toBeGreaterThan(sender);
  });

  it("keeps addresses out of the logs", () => {
    for (const call of source.match(/logStep\([^;]*\);/g) ?? []) expect(call).not.toMatch(/recipientEmail|normalized\b/);
  });
});
