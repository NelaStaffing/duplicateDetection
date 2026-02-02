"use client";

import { useState, useMemo } from "react";
import type { MemberRecord, DuplicateGroup, ExportRow } from "@/types";
import { detectMemberDuplicates } from "@/lib/detection";

interface MemberDuplicatesProps {
  members: MemberRecord[];
  onComplete: (exportRows: ExportRow[]) => void;
}

const categoryLabels: Record<string, string> = {
  email_differs: "Email Differs",
  name_changed: "Name Changed",
  assistant_email: "Assistant Email",
  data_inconsistency: "Data Inconsistency",
};

const categoryColors: Record<string, string> = {
  email_differs: "bg-blue-100 text-blue-800 border-blue-200",
  name_changed: "bg-amber-100 text-amber-800 border-amber-200",
  assistant_email: "bg-pink-100 text-pink-800 border-pink-200",
  data_inconsistency: "bg-orange-100 text-orange-800 border-orange-200",
};

export default function MemberDuplicates({
  members,
  onComplete,
}: MemberDuplicatesProps) {
  const duplicateGroups = useMemo(
    () => detectMemberDuplicates(members),
    [members]
  );

  const [decisions, setDecisions] = useState<
    Record<string, { accepted: boolean; action: DuplicateGroup["suggestedAction"] }>
  >(() => {
    const initial: Record<string, { accepted: boolean; action: DuplicateGroup["suggestedAction"] }> = {};
    duplicateGroups.forEach((g) => {
      initial[g.id] = { accepted: true, action: g.suggestedAction };
    });
    return initial;
  });

  const [filterCategory, setFilterCategory] = useState<string>("all");

  const filteredGroups = useMemo(() => {
    if (filterCategory === "all") return duplicateGroups;
    return duplicateGroups.filter((g) => g.category === filterCategory);
  }, [duplicateGroups, filterCategory]);

  const categories = useMemo(() => {
    const cats = new Map<string, number>();
    duplicateGroups.forEach((g) => {
      cats.set(g.category, (cats.get(g.category) || 0) + 1);
    });
    return cats;
  }, [duplicateGroups]);

  function toggleDecision(groupId: string) {
    setDecisions((prev) => ({
      ...prev,
      [groupId]: { ...prev[groupId], accepted: !prev[groupId].accepted },
    }));
  }

  function handleComplete() {
    const exportRows: ExportRow[] = [];

    for (const group of duplicateGroups) {
      const decision = decisions[group.id];
      if (!decision?.accepted) continue;

      const action = decision.action;
      const targetRecord = group.records.find(
        (r) => r.internalId === action.targetInternalId
      );

      if (targetRecord) {
        exportRows.push({
          internalId: action.targetInternalId,
          firmName: targetRecord.firmName,
          memberName: targetRecord.memberName,
          email: action.currentEmail,
          newEmail: action.newEmail,
        });
      }
    }

    onComplete(exportRows);
  }

  const acceptedCount = Object.values(decisions).filter((d) => d.accepted).length;

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-brand-violet-dark mb-1">
            Member vs Member Duplicates
          </h2>
          <p className="text-text-secondary text-sm">
            Found {duplicateGroups.length} potential duplicate groups from{" "}
            {members.length} member records
          </p>
        </div>
        <button
          onClick={handleComplete}
          className="px-5 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-brand-red-dark transition-colors shadow-sm"
        >
          Accept {acceptedCount} Changes & Continue
        </button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <button
          onClick={() => setFilterCategory("all")}
          className={`p-3 rounded-lg border text-left transition-colors ${
            filterCategory === "all"
              ? "border-brand-violet bg-brand-violet/5"
              : "border-border bg-surface-card hover:border-border-dark"
          }`}
        >
          <p className="text-2xl font-bold text-brand-violet-dark">
            {duplicateGroups.length}
          </p>
          <p className="text-xs text-text-muted">All Duplicates</p>
        </button>
        {Array.from(categories.entries()).map(([cat, count]) => (
          <button
            key={cat}
            onClick={() => setFilterCategory(cat)}
            className={`p-3 rounded-lg border text-left transition-colors ${
              filterCategory === cat
                ? "border-brand-violet bg-brand-violet/5"
                : "border-border bg-surface-card hover:border-border-dark"
            }`}
          >
            <p className="text-2xl font-bold text-brand-violet-dark">{count}</p>
            <p className="text-xs text-text-muted">{categoryLabels[cat]}</p>
          </button>
        ))}
      </div>

      {/* Duplicate groups */}
      <div className="space-y-4">
        {filteredGroups.map((group) => {
          const decision = decisions[group.id];
          const isAccepted = decision?.accepted;

          return (
            <div
              key={group.id}
              className={`bg-surface-card rounded-xl border shadow-sm overflow-hidden transition-all ${
                isAccepted ? "border-brand-violet/30" : "border-border opacity-60"
              }`}
            >
              {/* Group header */}
              <div className="flex items-center justify-between px-5 py-3 bg-surface-alt border-b border-border">
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                      categoryColors[group.category]
                    }`}
                  >
                    {categoryLabels[group.category]}
                  </span>
                  <span className="text-sm text-text-secondary">
                    {group.records.length} records
                  </span>
                  <span className="text-sm text-text-muted">
                    Confidence: {Math.round(group.confidence * 100)}%
                  </span>
                </div>
                <button
                  onClick={() => toggleDecision(group.id)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    isAccepted
                      ? "bg-brand-red text-white hover:bg-brand-red-dark"
                      : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                  }`}
                >
                  {isAccepted ? "Accepted" : "Skipped"}
                </button>
              </div>

              {/* Records table */}
              <div className="px-5 py-3">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-text-muted">
                      <th className="pb-2 pr-3 font-medium">ID</th>
                      <th className="pb-2 pr-3 font-medium">Date</th>
                      <th className="pb-2 pr-3 font-medium">Firm Name</th>
                      <th className="pb-2 pr-3 font-medium">Member Name</th>
                      <th className="pb-2 pr-3 font-medium">Email</th>
                      <th className="pb-2 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.records.map((record, idx) => {
                      const isTarget =
                        record.internalId ===
                        group.suggestedAction.targetInternalId;
                      const isSource = !isTarget && idx === 0;

                      return (
                        <tr
                          key={record.internalId}
                          className={`border-t border-border/50 ${
                            isTarget ? "bg-red-50/50" : ""
                          }`}
                        >
                          <td className="py-2 pr-3 font-mono text-xs">
                            {record.internalId}
                          </td>
                          <td className="py-2 pr-3 text-xs text-text-muted">
                            {record.dateCreated}
                          </td>
                          <td className="py-2 pr-3">{record.firmName}</td>
                          <td className="py-2 pr-3 font-medium">
                            {record.memberName}
                          </td>
                          <td className="py-2 pr-3">
                            <span
                              className={
                                isTarget
                                  ? "line-through text-text-muted"
                                  : "text-brand-violet-dark font-medium"
                              }
                            >
                              {record.email}
                            </span>
                          </td>
                          <td className="py-2">
                            {isSource && (
                              <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded text-xs font-medium">
                                Newer
                              </span>
                            )}
                            {isTarget && (
                              <span className="px-2 py-0.5 bg-red-100 text-red-800 rounded text-xs font-medium">
                                Update
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Action description */}
              <div className="px-5 py-3 bg-surface-alt border-t border-border">
                <div className="flex items-start gap-2">
                  <svg
                    className="w-4 h-4 mt-0.5 text-brand-violet flex-shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div className="text-sm text-text-secondary">
                    <p>{group.reason}</p>
                    <p className="mt-1 font-medium text-brand-violet-dark">
                      Update ID {group.suggestedAction.targetInternalId}:{" "}
                      <span className="line-through text-text-muted">
                        {group.suggestedAction.currentEmail}
                      </span>{" "}
                      &rarr;{" "}
                      <span className="text-brand-red">
                        {group.suggestedAction.newEmail}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {duplicateGroups.length === 0 && (
        <div className="text-center py-16 text-text-muted">
          <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-lg font-medium">No Member Duplicates Found</p>
          <p className="text-sm mt-1">All member records appear to be unique.</p>
        </div>
      )}

      {/* Bottom action */}
      {duplicateGroups.length > 0 && (
        <div className="mt-6 flex justify-end">
          <button
            onClick={handleComplete}
            className="px-6 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-brand-red-dark transition-colors shadow-sm"
          >
            Accept {acceptedCount} Changes & Continue to Client Matching
          </button>
        </div>
      )}
    </div>
  );
}
