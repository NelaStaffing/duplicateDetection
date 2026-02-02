"use client";

import { useState } from "react";
import type { MemberRecord, ClientRecord, ExportRow, Step } from "@/types";
import Header from "@/components/Header";
import UploadStep from "@/components/UploadStep";
import MemberDuplicates from "@/components/MemberDuplicates";
import ClientMemberDuplicates from "@/components/ClientMemberDuplicates";
import ExportStep from "@/components/ExportStep";

export default function Home() {
  const [currentStep, setCurrentStep] = useState<Step>("upload");
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [memberExportRows, setMemberExportRows] = useState<ExportRow[]>([]);
  const [clientExportRows, setClientExportRows] = useState<ExportRow[]>([]);

  function handleDataLoaded(
    loadedMembers: MemberRecord[],
    loadedClients: ClientRecord[]
  ) {
    setMembers(loadedMembers);
    setClients(loadedClients);
    setCurrentStep("member_vs_member");
  }

  function handleMemberDuplicatesComplete(exportRows: ExportRow[]) {
    setMemberExportRows(exportRows);
    setCurrentStep("client_vs_member");
  }

  function handleClientMemberComplete(exportRows: ExportRow[]) {
    setClientExportRows(exportRows);
    setCurrentStep("export");
  }

  function handleRestart() {
    setCurrentStep("upload");
    setMembers([]);
    setClients([]);
    setMemberExportRows([]);
    setClientExportRows([]);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header currentStep={currentStep} onStepClick={setCurrentStep} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        {currentStep === "upload" && (
          <UploadStep
            onDataLoaded={handleDataLoaded}
            membersCount={members.length}
            clientsCount={clients.length}
          />
        )}

        {currentStep === "member_vs_member" && (
          <MemberDuplicates
            members={members}
            onComplete={handleMemberDuplicatesComplete}
          />
        )}

        {currentStep === "client_vs_member" && (
          <ClientMemberDuplicates
            members={members}
            clients={clients}
            onComplete={handleClientMemberComplete}
          />
        )}

        {currentStep === "export" && (
          <ExportStep
            memberExportRows={memberExportRows}
            clientExportRows={clientExportRows}
            onRestart={handleRestart}
          />
        )}
      </main>

      <footer className="border-t border-border bg-surface-card">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between text-xs text-text-muted">
          <p>Duplicate Contact Detection System</p>
          <p>
            {members.length > 0 && (
              <span>
                {members.length} members
                {clients.length > 0 ? ` | ${clients.length} clients` : ""} loaded
              </span>
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}
