import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("dns", () => ({ promises: { resolveTxt: vi.fn() } }));

import { promises as dns } from "dns";
import { checkOwnership, isPrivateHost, newVerifyToken, parseTarget, portOf } from "@/lib/scanner/targets";

const resolveTxt = vi.mocked(dns.resolveTxt);

describe("parseTarget", () => {
  it("normalizes URLs", () => {
    expect(parseTarget("  HTTPS://Example.COM/app/ ")).toEqual({
      kind: "url",
      value: "https://example.com/app",
      host: "example.com",
      isPrivate: false,
    });
  });

  it("keeps the port of a URL", () => {
    const t = parseTarget("http://example.com:8080/");
    expect(t).toMatchObject({ value: "http://example.com:8080", host: "example.com" });
  });

  it("accepts bare hosts, IPs and host:port", () => {
    expect(parseTarget("example.org")).toMatchObject({ kind: "host", value: "example.org", isPrivate: false });
    expect(parseTarget("192.168.1.10:8080")).toMatchObject({ value: "192.168.1.10:8080", host: "192.168.1.10", isPrivate: true });
    expect(parseTarget("[::1]")).toMatchObject({ host: "::1", isPrivate: true });
  });

  it("rejects credentials, junk and empty input", () => {
    expect(parseTarget("https://user:pw@example.com")).toEqual({ error: expect.stringMatching(/credentials/) });
    expect(parseTarget("")).toHaveProperty("error");
    expect(parseTarget("not a host!")).toHaveProperty("error");
    expect(parseTarget("-bad-.com")).toHaveProperty("error");
    expect(parseTarget("ftp://example.com")).toHaveProperty("error");
  });
});

describe("isPrivateHost", () => {
  it.each([
    "10.1.2.3", "127.0.0.1", "172.16.0.1", "172.31.255.255", "192.168.0.1", "169.254.1.1", "100.64.0.1",
    "::1", "fd00::1", "fe80::1", "localhost", "nas", "printer.local", "router.lan", "host.docker.internal",
  ])("%s is private", (h) => expect(isPrivateHost(h)).toBe(true));

  it.each(["8.8.8.8", "172.32.0.1", "100.128.0.1", "2001:4860::8888", "example.com", "sub.example.co.uk"])(
    "%s is public",
    (h) => expect(isPrivateHost(h)).toBe(false),
  );
});

describe("portOf", () => {
  it("reads ports from URLs and host:port values", () => {
    expect(portOf("https://example.com:8443/x", "url")).toBe("8443");
    expect(portOf("https://example.com/x", "url")).toBeUndefined();
    expect(portOf("example.com:8080", "host")).toBe("8080");
    expect(portOf("example.com", "host")).toBeUndefined();
  });
});

describe("newVerifyToken", () => {
  it("is unique and unguessable-looking", () => {
    const a = newVerifyToken();
    expect(a).toMatch(/^surface-scanner-verify=[0-9a-f]{32}$/);
    expect(newVerifyToken()).not.toBe(a);
  });
});

describe("checkOwnership", () => {
  const token = "surface-scanner-verify=abc";

  afterEach(() => {
    vi.unstubAllGlobals();
    resolveTxt.mockReset();
  });

  it("accepts a matching TXT record on the _surface-scanner subdomain", async () => {
    resolveTxt.mockResolvedValueOnce([["surface-scanner-", "verify=abc"]]);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const r = await checkOwnership("example.com", token);
    expect(r).toMatchObject({ ok: true, method: "dns" });
    expect(resolveTxt).toHaveBeenCalledWith("_surface-scanner.example.com");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("falls back to the well-known file and does not follow redirects", async () => {
    resolveTxt.mockRejectedValue(new Error("ENOTFOUND"));
    const fetchMock = vi.fn().mockResolvedValue(new Response(`${token}\n`, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await checkOwnership("example.com", token, "8443");
    expect(r).toMatchObject({ ok: true, method: "http" });
    expect(fetchMock.mock.calls[0][0]).toBe("https://example.com:8443/.well-known/surface-scanner.txt");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
  });

  it("fails when neither DNS nor the file has the token", async () => {
    resolveTxt.mockResolvedValue([["some-other-record"]]);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 200 })));
    const r = await checkOwnership("example.com", token);
    expect(r.ok).toBe(false);
    expect(r.detail).toMatch(/token not found/);
  });

  it("does not accept a token shown on an error page", async () => {
    resolveTxt.mockRejectedValue(new Error("no"));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(token, { status: 404 })));
    expect((await checkOwnership("example.com", token)).ok).toBe(false);
  });

  it("skips DNS for IP addresses and brackets IPv6", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error("down"));
    vi.stubGlobal("fetch", fetchMock);
    const r = await checkOwnership("2001:db8::1", token);
    expect(resolveTxt).not.toHaveBeenCalled();
    expect(fetchMock.mock.calls[0][0]).toBe("https://[2001:db8::1]/.well-known/surface-scanner.txt");
    expect(r).toMatchObject({ ok: false, detail: expect.stringMatching(/unreachable/) });
  });
});
