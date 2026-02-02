export interface MemberRecord {
  internalId: number;
  countOfId: number;
  dateCreated: string;
  firmName: string;
  memberName: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface ClientRecord {
  internalId: number;
  name: string;
  modifiedFirstName: string;
  email: string;
}

export interface DuplicateGroup {
  id: string;
  records: MemberRecord[];
  suggestedAction: DuplicateAction;
  confidence: number;
  reason: string;
  category: "email_differs" | "name_changed" | "assistant_email" | "data_inconsistency";
}

export interface ClientMemberMatch {
  id: string;
  memberRecord: MemberRecord;
  clientRecord: ClientRecord;
  suggestedAction: DuplicateAction;
  confidence: number;
  reason: string;
  category: "assistant_email" | "email_mismatch" | "general_email" | "better_member_email";
}

export interface DuplicateAction {
  type: "update_email" | "defer_to_client" | "defer_to_newer" | "manual_review";
  targetInternalId: number;
  currentEmail: string;
  newEmail: string;
}

export interface ExportRow {
  internalId: number;
  firmName: string;
  memberName: string;
  email: string;
  newEmail: string;
}

export type Step = "upload" | "member_vs_member" | "client_vs_member" | "export";
