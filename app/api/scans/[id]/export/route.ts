import { prisma } from "@/lib/data-broker-remover/db";

export const dynamic = "force-dynamic";

function csvCell(v: unknown): string {
  const s = v == null ? "" : String(v);
  // Quote everything; neutralize spreadsheet formula injection
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const format = new URL(req.url).searchParams.get("format") ?? "json";
  const scan = await prisma.scan.findUnique({
    where: { id: Number(id) },
    include: { target: true, findings: { orderBy: { id: "asc" } } },
  });
  if (!scan) return new Response("Not found", { status: 404 });

  const filename = `scan-${scan.id}-${scan.target.host.replace(/[^a-z0-9.-]/gi, "_")}`;

  if (format === "csv") {
    const cols = ["severity", "name", "engine", "ruleId", "location", "description", "remediation", "references", "evidence"] as const;
    const lines = [
      cols.join(","),
      ...scan.findings.map((f) => cols.map((c) => csvCell(f[c])).join(",")),
    ];
    return new Response(lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.csv"`,
      },
    });
  }

  const body = {
    scan: {
      id: scan.id,
      profile: scan.profile,
      status: scan.status,
      createdAt: scan.createdAt,
      startedAt: scan.startedAt,
      finishedAt: scan.finishedAt,
      error: scan.error,
    },
    target: { value: scan.target.value, kind: scan.target.kind, verifyMethod: scan.target.verifyMethod },
    findings: scan.findings.map(({ scanId: _s, ...f }) => f),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="${filename}.json"`,
    },
  });
}
