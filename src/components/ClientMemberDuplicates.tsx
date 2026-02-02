"use client";

import { useState, useMemo } from "react";
import type { MemberRecord, ClientRecord, ClientMemberMatch, ExportRow } from "@/types";
import { detectClientMemberMatches } from "@/lib/detection";

interface ClientMemberDuplicatesProps {
  members: MemberRecord[];
  clients: ClientRecord[];
  onComplete: (exportRows: ExportRow[]) => void;
}

const categoryLabels: Record<string, string> = {
  assistant_email: "Assistant Email",
  email_mismatch: "Email Mismatch",
  general_email: "General Emails",
  better_member_email: "Better Member Email",
};

const categoryColors: Record<string, string> = {
  assistant_email: "bg-pink-100 text-pink-800 border-pink-200",
  email_mismatch: "bg-blue-100 text-blue-800 border-blue-200",
  general_email: "bg-amber-100 text-amber-800 border-amber-200",
  better_member_email: "bg-purple-100 text-purple-800 border-purple-200",
};

export default function ClientMemberDuplicates({
  members,
  clients,
  onComplete,
}: ClientMemberDuplicatesProps) {
  const matches = useMemo(
    () => detectClientMemberMatches(members, clients),
    [members, clients]
  );

  const [decisions, setDecisions] = useState<
    Record<string, { accepted: boolean; action: ClientMemberMatch["suggestedAction"] }>
  >(() => {
    const initial: Record<string, { accepted: boolean; action: ClientMemberMatch["suggestedAction"] }> = {};
    matches.forEach((m) => {
      initial[m.id] = { accepted: true, action: m.suggestedAction };
    });
    return initial;
  });

  const [filterCategory, setFilterCategory] = useState<string>("all");

  const filteredMatches = useMemo(() => {
    if (filterCategory === "all") return matches;
    return matches.filter((m) => m.category === filterCategory);
  }, [matches, filterCategory]);

  const categories = useMemo(() => {
    const cats = new Map<string, number>();
    matches.forEach((m) => {
      cats.set(m.category, (cats.get(m.category) || 0) + 1);
    });
    return cats;
  }, [matches]);

  function toggleDecision(matchId: string) {
    setDecisions((prev) => ({
      ...prev,
      [matchId]: { ...prev[matchId], accepted: !prev[matchId].accepted },
    }));
  }

  function handleComplete() {
    const exportRows: ExportRow[] = [];

    for (const match of matches) {
      const decision = decisions[match.id];
      if (!decision?.accepted) continue;

      exportRows.push({
        internalId: match.memberRecord.internalId,
        firmName: match.memberRecord.firmName,
        memberName: match.memberRecord.memberName,
        email: match.suggestedAction.currentEmail,
        newEmail: match.suggestedAction.newEmail,
      });
    }

    onComplete(exportRows);
  }

  const acceptedCount = Object.values(decisions).filter((d) => d.accepted).length;

  if (clients.length === 0) {
    return (
      <div className="text-center py-16">
        <svg className="w-12 h-12 mx-auto mb-3 text-text-muted opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-lg font-medium text-text-primary">No Client List Uploaded</p>
        <p className="text-sm text-text-muted mt-1 mb-4">
          Upload a Client list to enable cross-database matching.
        </p>
        <button
          onClick={() => onComplete([])}
          className="px-6 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-brand-red-dark transition-colors"
        >
          Skip to Export
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-brand-violet-dark mb-1">
            Client vs Member Matches
          </h2>
          <p className="text-text-secondary text-sm">
            Found {matches.length} member records matching client records.
            Client database takes priority for resolution.
          </p>
        </div>
        <button
          onClick={handleComplete}
          className="px-5 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-brand-red-dark transition-colors shadow-sm"
        >
          Accept {acceptedCount} Changes & Export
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
            {matches.length}
          </p>
          <p className="text-xs text-text-muted">All Matches</p>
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

      {/* Match cards */}
      <div className="space-y-4">
        {filteredMatches.map((match) => {
          const decision = decisions[match.id];
          const isAccepted = decision?.accepted;

          return (
            <div
              key={match.id}
              className={`bg-surface-card rounded-xl border shadow-sm overflow-hidden transition-all ${
                isAccepted ? "border-brand-violet/30" : "border-border opacity-60"
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-3 bg-surface-alt border-b border-border">
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                      categoryColors[match.category]
                    }`}
                  >
                    {categoryLabels[match.category]}
                  </span>
                  <span className="text-sm text-text-muted">
                    Confidence: {Math.round(match.confidence * 100)}%
                  </span>
                </div>
                <button
                  onClick={() => toggleDecision(match.id)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    isAccepted
                      ? "bg-brand-red text-white hover:bg-brand-red-dark"
                      : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                  }`}
                >
                  {isAccepted ? "Accepted" : "Skipped"}
                </button>
              </div>

              {/* Records comparison */}
              <div className="px-5 py-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Member Record */}
                  <div className="border border-amber-200 rounded-lg p-3 bg-amber-50/30">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded text-xs font-medium">
                        Member Record
                      </span>
                      <span className="text-xs text-text-muted">
                        ID: {match.memberRecord.internalId}
                      </span>
                    </div>
                    <table className="w-full text-sm">
                      <tbody>
                        <tr>
                          <td className="py-1 pr-3 text-text-muted w-24">Name</td>
                          <td className="py-1 font-medium">{match.memberRecord.memberName}</td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-3 text-text-muted">Firm</td>
                          <td className="py-1">{match.memberRecord.firmName}</td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-3 text-text-muted">Email</td>
                          <td className="py-1">
                            <span className="line-through text-text-muted">
                              {match.memberRecord.email}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Client Record */}
                  <div className="border border-green-200 rounded-lg p-3 bg-green-50/30">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded text-xs font-medium">
                        Client Record
                      </span>
                      <span className="text-xs text-text-muted">
                        ID: {match.clientRecord.internalId}
                      </span>
                    </div>
                    <table className="w-full text-sm">
                      <tbody>
                        <tr>
                          <td className="py-1 pr-3 text-text-muted w-24">Name</td>
                          <td className="py-1 font-medium">{match.clientRecord.name}</td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-3 text-text-muted">First Name</td>
                          <td className="py-1">{match.clientRecord.modifiedFirstName}</td>
                        </tr>
                        <tr>
                          <td className="py-1 pr-3 text-text-muted">Email</td>
                          <td className="py-1 text-brand-red font-medium">
                            {match.clientRecord.email}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Action */}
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
                    <p>{match.reason}</p>
                    <p className="mt-1 font-medium text-brand-violet-dark">
                      Update Member ID {match.memberRecord.internalId}:{" "}
                      <span className="line-through text-text-muted">
                        {match.suggestedAction.currentEmail}
                      </span>{" "}
                      &rarr;{" "}
                      <span className="text-brand-red">
                        {match.suggestedAction.newEmail}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {matches.length === 0 && (
        <div className="text-center py-16 text-text-muted">
          <svg className="w-12 h-12 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-lg font-medium">No Client-Member Matches Found</p>
          <p className="text-sm mt-1">No member records match the client database.</p>
          <button
            onClick={() => onComplete([])}
            className="mt-4 px-6 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-brand-red-dark transition-colors"
          >
            Continue to Export
          </button>
        </div>
      )}

      {matches.length > 0 && (
        <div className="mt-6 flex justify-end">
          <button
            onClick={handleComplete}
            className="px-6 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-brand-red-dark transition-colors shadow-sm"
          >
            Accept {acceptedCount} Changes & Export Results
          </button>
        </div>
      )}
    </div>
  );
}
