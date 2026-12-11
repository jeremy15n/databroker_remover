import { beforeEach, describe, expect, it, vi } from "vitest";

const prisma = {
  user: { upsert: vi.fn(), update: vi.fn() },
  broker: { findMany: vi.fn() },
  removalRequest: { create: vi.fn() },
};
const sendMail = vi.fn();
const getMailer = vi.fn();
const getProfile = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/data-broker-remover/db", () => ({ prisma }));
vi.mock("@/lib/data-broker-remover/mail", async (orig) => ({
  ...(await orig<typeof import("@/lib/data-broker-remover/mail")>()),
  getMailer,
}));
vi.mock("@/lib/data-broker-remover/profile", async (orig) => ({
  ...(await orig<typeof import("@/lib/data-broker-remover/profile")>()),
  getProfile,
}));

const { sendRemovalRequests } = await import("@/actions/data-broker-remover/send-emails");

const profile = {
  fullName: "Ann Example",
  email: "ann@example.com",
  street: "1 Main St",
  city: "Springfield",
  state: "IL",
  postcode: "62701",
  country: "US",
};
const brokers = [1, 2, 3, 4, 5].map((id) => ({ id, name: `Broker ${id}`, email: `privacy@b${id}.com` }));
const now = () => Math.floor(Date.now() / 1000);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {}); // failures are logged on purpose
  getProfile.mockResolvedValue(profile);
  getMailer.mockResolvedValue({ transporter: { sendMail }, config: { from: "ann@example.com", replyTo: "ann@example.com" } });
  prisma.user.upsert.mockResolvedValue({ id: "h", lastSent: null });
  prisma.broker.findMany.mockResolvedValue(brokers);
  sendMail.mockResolvedValue({});
});

describe("sendRemovalRequests", () => {
  it("emails every broker, CCs the user and records the send", async () => {
    const r = await sendRemovalRequests("standard");
    expect(r).toEqual({ success: true, sent: 5, failed: 0 });
    expect(sendMail).toHaveBeenCalledTimes(5);
    expect(sendMail.mock.calls[0][0]).toMatchObject({ to: "privacy@b1.com", cc: "ann@example.com" });
    expect(prisma.removalRequest.create).toHaveBeenCalledTimes(5);
    expect(prisma.user.update).toHaveBeenCalledWith(expect.objectContaining({ data: { lastSent: expect.any(Number) } }));
  });

  it("includes US-only brokers only for US users", async () => {
    await sendRemovalRequests("standard");
    expect(prisma.broker.findMany.mock.calls[0][0].where.region).toEqual({ in: ["ALL", "US"] });
    getProfile.mockResolvedValue({ ...profile, country: "Germany" });
    await sendRemovalRequests("gdpr");
    expect(prisma.broker.findMany.mock.calls[1][0].where.region).toEqual({ in: ["ALL"] });
  });

  it("refuses to send again within the cooldown", async () => {
    prisma.user.upsert.mockResolvedValue({ id: "h", lastSent: now() - 10 * 86400 });
    const r = await sendRemovalRequests("standard");
    expect(r.success).toBe(false);
    expect(r.error).toMatch(/10 days ago.*again in 35 days/);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("allows sending after the cooldown", async () => {
    prisma.user.upsert.mockResolvedValue({ id: "h", lastSent: now() - 46 * 86400 });
    expect((await sendRemovalRequests("standard")).success).toBe(true);
  });

  it("needs a profile, an address and email settings", async () => {
    getProfile.mockResolvedValueOnce(null);
    expect((await sendRemovalRequests("standard")).error).toMatch(/My info/);
    getProfile.mockResolvedValueOnce({ ...profile, street: null });
    expect((await sendRemovalRequests("standard")).error).toMatch(/street address/);
    getMailer.mockResolvedValueOnce(null);
    expect((await sendRemovalRequests("standard")).error).toMatch(/Settings/);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("keeps going when one broker fails", async () => {
    sendMail.mockRejectedValueOnce(Object.assign(new Error("550 mailbox unavailable"), { responseCode: 550 })).mockResolvedValue({});
    const r = await sendRemovalRequests("standard");
    expect(r).toEqual({ success: true, sent: 4, failed: 1 });
    expect(prisma.removalRequest.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ brokerId: 1, status: "failed", notes: expect.any(String) }),
    });
  });

  it("stops after 3 failures in a row at the start and doesn't start the cooldown", async () => {
    sendMail.mockRejectedValue(Object.assign(new Error("535 auth failed"), { responseCode: 535 }));
    const r = await sendRemovalRequests("standard");
    expect(sendMail).toHaveBeenCalledTimes(3);
    expect(r.success).toBe(false);
    expect(r.error).toMatch(/App Password/);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});
