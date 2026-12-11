"use client";

import { useState } from "react";
import { updateRequestStatus } from "@/actions/data-broker-remover/tracking";
import { TrackingEntry } from "@/lib/data-broker-remover/types";

interface TrackingDashboardProps {
  requests: TrackingEntry[];
  webFormBrokers: {
    id: number;
    name: string;
    webFormUrl: string | null;
    category: string;
  }[];
}

const STATUS_COLORS: Record<string, string> = {
  sent: "bg-yellow-900/30 text-yellow-400 border-yellow-700",
  acknowledged: "bg-blue-900/30 text-blue-400 border-blue-700",
  completed: "bg-green-900/30 text-green-400 border-green-700",
  failed: "bg-red-900/30 text-red-400 border-red-700",
};

export function TrackingDashboard({
  requests: initialRequests,
  webFormBrokers,
}: TrackingDashboardProps) {
  const [requests, setRequests] = useState(initialRequests);
  const [filter, setFilter] = useState<string>("all");

  const filtered =
    filter === "all" ? requests : requests.filter((r) => r.status === filter);

  const counts = {
    total: requests.length,
    sent: requests.filter((r) => r.status === "sent").length,
    acknowledged: requests.filter((r) => r.status === "acknowledged").length,
    completed: requests.filter((r) => r.status === "completed").length,
    failed: requests.filter((r) => r.status === "failed").length,
  };

  const handleStatusChange = async (id: number, newStatus: string) => {
    const result = await updateRequestStatus(id, newStatus);
    if (result.success) {
      setRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? {
                ...r,
                status: newStatus,
                responseDate:
                  newStatus !== "sent" ? new Date().toISOString() : null,
              }
            : r,
        ),
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "Total", value: counts.total, key: "all" },
          { label: "Sent", value: counts.sent, key: "sent" },
          { label: "Acknowledged", value: counts.acknowledged, key: "acknowledged" },
          { label: "Completed", value: counts.completed, key: "completed" },
          { label: "Failed", value: counts.failed, key: "failed" },
        ].map((stat) => (
          <button
            key={stat.key}
            onClick={() => setFilter(stat.key)}
            className={`p-3 rounded-lg border text-center transition-colors ${
              filter === stat.key
                ? "border-green-500 bg-green-900/20"
                : "border-plum-600 bg-plum-800 hover:border-plum-500"
            }`}
          >
            <p className="text-2xl font-bold text-warmgray">{stat.value}</p>
            <p className="text-xs text-warmgray/60">{stat.label}</p>
          </button>
        ))}
      </div>

      {/* Email-based requests */}
      {filtered.length > 0 ? (
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-warmgray">
            Email Removal Requests
          </h3>
          <div className="space-y-2">
            {filtered.map((request) => (
              <div
                key={request.id}
                className="flex items-center justify-between p-3 bg-plum-800 rounded-lg border border-plum-600"
              >
                <div className="flex-1">
                  <p className="text-warmgray font-medium">
                    {request.brokerName}
                  </p>
                  <p className="text-xs text-warmgray/50">
                    Sent: {request.sentAt.slice(0, 10)}
                    {request.responseDate &&
                      ` | Response: ${request.responseDate.slice(0, 10)}`}
                  </p>
                </div>
                <select
                  value={request.status}
                  onChange={(e) =>
                    handleStatusChange(request.id, e.target.value)
                  }
                  className={`px-2 py-1 rounded border text-xs font-medium ${STATUS_COLORS[request.status] || ""}`}
                >
                  <option value="sent">Sent</option>
                  <option value="acknowledged">Acknowledged</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-warmgray/60">
            {requests.length === 0
              ? "No removal requests sent yet. Use the tool on the home page to get started."
              : "No requests match the current filter."}
          </p>
        </div>
      )}

      {/* Web Form Brokers */}
      {webFormBrokers.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-warmgray">
            Manual Opt-Out Required
          </h3>
          <p className="text-sm text-warmgray/60">
            These brokers require you to visit their website to opt out. Click
            each link to go to their removal page.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {webFormBrokers.map((broker) => (
              <a
                key={broker.id}
                href={broker.webFormUrl!}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 bg-plum-800 rounded-lg border border-plum-600 hover:border-plum-500 transition-colors group"
              >
                <span className="text-warmgray font-medium">{broker.name}</span>
                <span className="text-xs text-warmgray/40 group-hover:text-warmgray/70">
                  Visit opt-out page &rarr;
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
