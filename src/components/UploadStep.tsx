"use client";

import { useRef, useState } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { MemberRecord, ClientRecord } from "@/types";
import { sampleMembers, sampleClients } from "@/lib/sampleData";

interface UploadStepProps {
  onDataLoaded: (members: MemberRecord[], clients: ClientRecord[]) => void;
  membersCount: number;
  clientsCount: number;
}

const ACCEPTED_TYPES = ".csv,.xlsx,.xls";

function excelToRows(file: File): Promise<Record<string, string>[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, string>>(firstSheet, {
          raw: false,
          defval: "",
        });
        resolve(rows);
      } catch {
        reject(new Error("Failed to parse Excel file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsArrayBuffer(file);
  });
}

function isExcel(file: File): boolean {
  const ext = file.name.toLowerCase();
  return ext.endsWith(".xlsx") || ext.endsWith(".xls");
}

function mapMemberRow(row: Record<string, string>): MemberRecord {
  return {
    internalId: parseInt(row["Internal ID"] || row["internalId"] || "0"),
    countOfId: parseInt(row["Count of ID"] || row["countOfId"] || "1"),
    dateCreated: row["Date Created"] || row["dateCreated"] || "",
    firmName: row["Firm Name"] || row["firmName"] || "",
    memberName: row["Member Name"] || row["memberName"] || "",
    firstName: row["First Name"] || row["firstName"] || "",
    lastName: row["Last Name"] || row["lastName"] || "",
    email: row["Email"] || row["email"] || "",
  };
}

function mapClientRow(row: Record<string, string>): ClientRecord {
  return {
    internalId: parseInt(row["Internal ID"] || row["internalId"] || "0"),
    name: row["Name"] || row["name"] || "",
    modifiedFirstName: row["Modified First Name"] || row["modifiedFirstName"] || "",
    email: row["Email"] || row["email"] || "",
  };
}

export default function UploadStep({
  onDataLoaded,
  membersCount,
  clientsCount,
}: UploadStepProps) {
  const memberFileRef = useRef<HTMLInputElement>(null);
  const clientFileRef = useRef<HTMLInputElement>(null);
  const [memberFile, setMemberFile] = useState<string>("");
  const [clientFile, setClientFile] = useState<string>("");
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  async function parseMemberFile(file: File) {
    try {
      let rows: Record<string, string>[];

      if (isExcel(file)) {
        rows = await excelToRows(file);
      } else {
        rows = await new Promise((resolve, reject) => {
          Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => resolve(results.data as Record<string, string>[]),
            error: () => reject(new Error("Failed to read CSV file.")),
          });
        });
      }

      const parsed = rows.map(mapMemberRow).filter((m) => m.internalId && m.email);
      setMembers(parsed);
      setMemberFile(file.name);
      setErrors((prev) => prev.filter((e) => !e.includes("Member")));
    } catch {
      setErrors((prev) => [...prev, "Failed to parse Member file. Check format and column headers."]);
    }
  }

  async function parseClientFile(file: File) {
    try {
      let rows: Record<string, string>[];

      if (isExcel(file)) {
        rows = await excelToRows(file);
      } else {
        rows = await new Promise((resolve, reject) => {
          Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => resolve(results.data as Record<string, string>[]),
            error: () => reject(new Error("Failed to read CSV file.")),
          });
        });
      }

      const parsed = rows.map(mapClientRow).filter((c) => c.internalId && c.email);
      setClients(parsed);
      setClientFile(file.name);
      setErrors((prev) => prev.filter((e) => !e.includes("Client")));
    } catch {
      setErrors((prev) => [...prev, "Failed to parse Client file. Check format and column headers."]);
    }
  }

  function loadSampleData() {
    setMembers(sampleMembers);
    setClients(sampleClients);
    setMemberFile("sample_members (built-in)");
    setClientFile("sample_clients (built-in)");
    onDataLoaded(sampleMembers, sampleClients);
  }

  function handleProceed() {
    if (members.length === 0) {
      setErrors(["Please upload a Member list file."]);
      return;
    }
    onDataLoaded(members, clients);
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h2 className="text-xl font-bold text-brand-violet-dark mb-2">
          Upload Your Data
        </h2>
        <p className="text-text-secondary">
          Upload your Member and Client lists as Excel (.xlsx, .xls) or CSV files
          to begin duplicate detection. The Client list is optional but enables
          cross-database matching.
        </p>
      </div>

      {/* Data source info cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Member List */}
        <div className="bg-surface-card rounded-xl border border-border p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
              <svg className="w-5 h-5 text-amber-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-brand-violet-dark">Member List</h3>
              <p className="text-xs text-text-muted">Lower accuracy, unqualified contacts</p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-text-secondary mb-4">
            <p>Required columns:</p>
            <code className="block bg-surface-alt p-2 rounded text-xs">
              Internal ID, Date Created, Firm Name, Member Name, First Name, Last Name, Email
            </code>
          </div>

          <input
            ref={memberFileRef}
            type="file"
            accept={ACCEPTED_TYPES}
            className="hidden"
            onChange={(e) => e.target.files?.[0] && parseMemberFile(e.target.files[0])}
          />

          <button
            onClick={() => memberFileRef.current?.click()}
            className="w-full border-2 border-dashed border-border-dark rounded-lg p-4 text-center hover:border-brand-violet hover:bg-surface-alt transition-colors cursor-pointer"
          >
            {memberFile ? (
              <div>
                <p className="font-medium text-brand-violet-dark">{memberFile}</p>
                <p className="text-xs text-text-muted mt-1">{members.length} records loaded</p>
              </div>
            ) : (
              <div>
                <p className="text-text-secondary font-medium">Click to upload Member file</p>
                <p className="text-xs text-text-muted mt-1">Accepts .xlsx, .xls, or .csv</p>
              </div>
            )}
          </button>
        </div>

        {/* Client List */}
        <div className="bg-surface-card rounded-xl border border-border p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <svg className="w-5 h-5 text-green-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-brand-violet-dark">Client List</h3>
              <p className="text-xs text-text-muted">Higher accuracy, qualified contacts</p>
            </div>
          </div>

          <div className="space-y-2 text-sm text-text-secondary mb-4">
            <p>Required columns:</p>
            <code className="block bg-surface-alt p-2 rounded text-xs">
              Internal ID, Name, Modified First Name, Email
            </code>
          </div>

          <input
            ref={clientFileRef}
            type="file"
            accept={ACCEPTED_TYPES}
            className="hidden"
            onChange={(e) => e.target.files?.[0] && parseClientFile(e.target.files[0])}
          />

          <button
            onClick={() => clientFileRef.current?.click()}
            className="w-full border-2 border-dashed border-border-dark rounded-lg p-4 text-center hover:border-brand-violet hover:bg-surface-alt transition-colors cursor-pointer"
          >
            {clientFile ? (
              <div>
                <p className="font-medium text-brand-violet-dark">{clientFile}</p>
                <p className="text-xs text-text-muted mt-1">{clients.length} records loaded</p>
              </div>
            ) : (
              <div>
                <p className="text-text-secondary font-medium">Click to upload Client file</p>
                <p className="text-xs text-text-muted mt-1">Optional - Accepts .xlsx, .xls, or .csv</p>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Errors */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          {errors.map((err, i) => (
            <p key={i} className="text-sm text-red-700">{err}</p>
          ))}
        </div>
      )}

      {/* Already loaded indicator */}
      {membersCount > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-green-700">
            Data already loaded: {membersCount} members
            {clientsCount > 0 ? `, ${clientsCount} clients` : ""}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleProceed}
          disabled={members.length === 0 && membersCount === 0}
          className="px-6 py-2.5 bg-brand-red text-white rounded-lg font-medium hover:bg-brand-red-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          Proceed to Detection
        </button>

        <button
          onClick={loadSampleData}
          className="px-6 py-2.5 border border-border-dark text-text-secondary rounded-lg font-medium hover:bg-surface-alt transition-colors"
        >
          Load Sample Data
        </button>
      </div>

      {/* Info panel */}
      <div className="mt-8 bg-surface-alt rounded-xl p-6 border border-border">
        <h3 className="font-semibold text-brand-violet-dark mb-3">
          How Duplicate Detection Works
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-text-secondary">
          <div>
            <p className="font-medium text-text-primary mb-1">Step 1: Member vs Member</p>
            <p>
              Identifies duplicate members by comparing names, firm names, and email
              domains. Detects assistant emails, name changes, and data inconsistencies.
            </p>
          </div>
          <div>
            <p className="font-medium text-text-primary mb-1">Step 2: Client vs Member</p>
            <p>
              Cross-references members against the authoritative client database.
              Always defers to client records for resolution.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
