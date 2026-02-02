"use client";

import { useMemo } from "react";
import Papa from "papaparse";
import type { ExportRow } from "@/types";

interface ExportStepProps {
  memberExportRows: ExportRow[];
  clientExportRows: ExportRow[];
  onRestart: () => void;
}

export default function ExportStep({
  memberExportRows,
  clientExportRows,
  onRestart,
}: ExportStepProps) {
  // Merge and deduplicate by internalId (client matches take priority)
  const allRows = useMemo(() => {
    const map = new Map<number, ExportRow>();

    // Add member rows first
    memberExportRows.forEach((row) => {
      map.set(row.internalId, row);
    });

    // Client rows override member rows
    clientExportRows.forEach((row) => {
      map.set(row.internalId, row);
    });

    return Array.from(map.values());
  }, [memberExportRows, clientExportRows]);

  function downloadCSV(rows: ExportRow[], filename: string) {
    const csvData = rows.map((row) => ({
      "Internal ID": row.internalId,
      "Firm Name": row.firmName,
      "Member Name": row.memberName,
      Email: row.email,
      "New Email": row.newEmail,
    }));

    const csv = Papa.unparse(csvData);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-brand-violet-dark mb-1">
            Export Results
          </h2>
          <p className="text-text-secondary text-sm">
            {allRows.length} email updates ready for export. Download the CSV to
            import into your system.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onRestart}
            className="px-5 py-2.5 border border-border-dark text-text-secondary rounded-lg font-medium hover:bg-surface-alt transition-colors"
          >
            Start Over
          </button>
          <button
            onClick={() => downloadCSV(allRows, "duplicate_resolution_export.csv")}
            disabled={allRows.length === 0}
            className="px-5 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-brand-red-dark transition-colors shadow-sm disabled:opacity-50"
          >
            Download All ({allRows.length})
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-surface-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-brand-violet-dark">
              Member vs Member
            </h3>
            <span className="text-2xl font-bold text-brand-red">
              {memberExportRows.length}
            </span>
          </div>
          <p className="text-sm text-text-muted mb-3">
            Email updates from member deduplication
          </p>
          {memberExportRows.length > 0 && (
            <button
              onClick={() =>
                downloadCSV(memberExportRows, "member_duplicates_export.csv")
              }
              className="text-sm text-brand-violet-dark font-medium hover:text-brand-red transition-colors"
            >
              Download Member CSV
            </button>
          )}
        </div>

        <div className="bg-surface-card rounded-xl border border-border p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-brand-violet-dark">
              Client vs Member
            </h3>
            <span className="text-2xl font-bold text-brand-red">
              {clientExportRows.length}
            </span>
          </div>
          <p className="text-sm text-text-muted mb-3">
            Email updates from client-member matching
          </p>
          {clientExportRows.length > 0 && (
            <button
              onClick={() =>
                downloadCSV(clientExportRows, "client_member_export.csv")
              }
              className="text-sm text-brand-violet-dark font-medium hover:text-brand-red transition-colors"
            >
              Download Client-Member CSV
            </button>
          )}
        </div>

        <div className="bg-brand-violet-dark rounded-xl p-5 text-white">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Combined Total</h3>
            <span className="text-2xl font-bold">{allRows.length}</span>
          </div>
          <p className="text-sm text-white/60 mb-3">
            Total unique email updates (deduplicated)
          </p>
          <button
            onClick={() =>
              downloadCSV(allRows, "duplicate_resolution_export.csv")
            }
            disabled={allRows.length === 0}
            className="text-sm font-medium text-white/90 hover:text-white transition-colors disabled:opacity-50"
          >
            Download Combined CSV
          </button>
        </div>
      </div>

      {/* Results table */}
      {allRows.length > 0 && (
        <div className="bg-surface-card rounded-xl border border-border shadow-sm overflow-hidden">
          <div className="px-5 py-3 bg-surface-alt border-b border-border">
            <h3 className="font-semibold text-brand-violet-dark">
              Export Preview
            </h3>
            <p className="text-xs text-text-muted mt-0.5">
              Import is based on Internal ID
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left bg-surface-alt/50 text-text-muted">
                  <th className="px-5 py-3 font-medium">Internal ID</th>
                  <th className="px-5 py-3 font-medium">Firm Name</th>
                  <th className="px-5 py-3 font-medium">Member Name</th>
                  <th className="px-5 py-3 font-medium">Current Email</th>
                  <th className="px-5 py-3 font-medium">New Email</th>
                </tr>
              </thead>
              <tbody>
                {allRows.map((row) => (
                  <tr
                    key={row.internalId}
                    className="border-t border-border/50 hover:bg-surface-alt/30 transition-colors"
                  >
                    <td className="px-5 py-3 font-mono text-xs">
                      {row.internalId}
                    </td>
                    <td className="px-5 py-3">{row.firmName}</td>
                    <td className="px-5 py-3 font-medium">{row.memberName}</td>
                    <td className="px-5 py-3 text-text-muted">
                      {row.email}
                    </td>
                    <td className="px-5 py-3 text-brand-red font-medium">
                      {row.newEmail}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {allRows.length === 0 && (
        <div className="text-center py-16 text-text-muted">
          <p className="text-lg font-medium">No Changes to Export</p>
          <p className="text-sm mt-1">
            No duplicate resolutions were accepted.
          </p>
        </div>
      )}
    </div>
  );
}
