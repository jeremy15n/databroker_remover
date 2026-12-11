import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/data-broker-remover/db", () => ({ prisma: {} }));

import { escapeHtml, renderGdprRemovalEmail, renderRemovalEmail } from "@/lib/data-broker-remover/email-templates";
import { explainSmtpError } from "@/lib/data-broker-remover/mail";
import { hashEmail, isUS, splitName } from "@/lib/data-broker-remover/profile";
import { formatTarget } from "@/lib/data-broker-remover/spiderfoot";
import { daysSinceUnix } from "@/lib/data-broker-remover/time";
import { zapRiskToSeverity } from "@/lib/scanner/zap";

const details = {
  name: "Ann <b>O'Neil</b>",
  street: "1 Main St & Co",
  city: "Springfield, IL",
  country: "US",
  postcode: "62701",
  email: "ann@example.com",
  companyName: "Acme \"Data\"",
};

describe("email templates", () => {
  it.each([renderRemovalEmail, renderGdprRemovalEmail])("escapes user details in HTML only", (render) => {
    const e = render(details);
    expect(e.html).toContain("Ann &lt;b&gt;O&#39;Neil&lt;/b&gt;");
    expect(e.html).toContain("1 Main St &amp; Co");
    expect(e.html).toContain("Acme &quot;Data&quot;");
    expect(e.html).not.toContain("<b>O'Neil</b>");
    expect(e.text).toContain("Ann <b>O'Neil</b>");
    expect(e.text).toContain("ann@example.com");
    expect(e.subject).toMatch(/Removal Request/);
  });

  it("GDPR template cites the right articles", () => {
    expect(renderGdprRemovalEmail(details).subject).toMatch(/Article 17.*1798\.105/);
  });

  it("escapeHtml handles every special character", () => {
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;");
  });
});

describe("explainSmtpError", () => {
  it("explains bad logins", () => {
    expect(explainSmtpError({ responseCode: 535, message: "535 5.7.8 Username and Password not accepted" })).toMatch(/App Password/);
  });
  it("explains app-password requirement", () => {
    expect(explainSmtpError(new Error("534-5.7.9 Application-specific password required"))).toMatch(/apppasswords/);
  });
  it("explains network errors", () => {
    expect(explainSmtpError({ code: "ENOTFOUND", message: "x" })).toMatch(/couldn't be found/);
    expect(explainSmtpError({ code: "ETIMEDOUT", message: "x" })).toMatch(/Couldn't connect/);
  });
  it("passes other messages through, truncated", () => {
    expect(explainSmtpError(new Error("x".repeat(1000)))).toHaveLength(300);
    expect(explainSmtpError("plain string")).toBe("plain string");
  });
});

describe("profile helpers", () => {
  it("hashEmail ignores case and spaces", () => {
    expect(hashEmail(" Ann@Example.COM ")).toBe(hashEmail("ann@example.com"));
    expect(hashEmail("ann@example.com")).toMatch(/^[0-9a-f]{64}$/);
    expect(hashEmail("ann@example.com")).not.toBe(hashEmail("bob@example.com"));
  });
  it.each(["US", "usa", "U.S.A.", "United States", "united states of america", " America "])("%s is the US", (c) =>
    expect(isUS(c)).toBe(true),
  );
  it.each(["UK", "Canada", "", null, undefined, "Australia"])("%s is not the US", (c) => expect(isUS(c)).toBe(false));
  it("splitName takes first and last words", () => {
    expect(splitName("  Mary  Jane   Watson ")).toEqual({ first: "Mary", last: "Watson" });
    expect(splitName("Cher")).toEqual({ first: "Cher", last: "" });
  });
});

describe("spiderfoot formatTarget", () => {
  it("formats each kind or rejects it", () => {
    expect(formatTarget("email", " a@b.co ")).toBe("a@b.co");
    expect(formatTarget("email", "nope")).toBeNull();
    expect(formatTarget("phone", "(555) 123-4567")).toBe("+15551234567");
    expect(formatTarget("phone", "1 555 123 4567")).toBe("+15551234567");
    expect(formatTarget("phone", "+44 20 7946 0958")).toBe("+442079460958");
    expect(formatTarget("phone", "12")).toBeNull();
    expect(formatTarget("name", 'Jane   "Q" Doe')).toBe('"Jane Q Doe"');
    expect(formatTarget("name", "Jane")).toBeNull();
    expect(formatTarget("username", "jdoe99")).toBe('"jdoe99"');
    expect(formatTarget("username", "two words")).toBeNull();
  });
});

describe("misc", () => {
  it("daysSinceUnix counts whole days", () => {
    const now = Date.UTC(2026, 0, 31);
    expect(daysSinceUnix(now / 1000, now)).toBe(0);
    expect(daysSinceUnix(now / 1000 - 86400 * 10 - 5, now)).toBe(10);
    expect(daysSinceUnix(now / 1000 - 86399, now)).toBe(0);
  });
  it("zapRiskToSeverity maps ZAP risk names", () => {
    expect(zapRiskToSeverity("High")).toBe("high");
    expect(zapRiskToSeverity("Medium")).toBe("medium");
    expect(zapRiskToSeverity("low")).toBe("low");
    expect(zapRiskToSeverity("Informational")).toBe("info");
  });
});
