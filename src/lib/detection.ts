import { stringSimilarity } from "string-similarity-js";
import type {
  MemberRecord,
  ClientRecord,
  DuplicateGroup,
  ClientMemberMatch,
  DuplicateAction,
} from "@/types";

// Common general/assistant email prefixes
const GENERAL_EMAIL_PREFIXES = [
  "info",
  "contact",
  "contactus",
  "office",
  "admin",
  "support",
  "help",
  "attorney",
  "attorneys",
  "lawyer",
  "lawyers",
  "legal",
  "firm",
  "reception",
  "frontdesk",
  "mail",
  "hello",
  "inquiries",
  "timesharefraudlawyers",
];

const GENERAL_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "aol.com",
  "msn.com",
  "icloud.com",
  "live.com",
  "mail.com",
  "protonmail.com",
];

/**
 * Normalize a name for comparison: lowercase, remove suffixes, trim
 */
function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/,?\s*(esq\.?|jr\.?|sr\.?|ii|iii|iv|llc|pllc|pc|psc)$/gi, "")
    .replace(/[^a-z\s]/g, "")
    .trim();
}

/**
 * Extract name parts (handles "Last, First" and "First Last" formats)
 */
function extractNameParts(name: string): { first: string; last: string } {
  const normalized = normalizeName(name);
  const parts = normalized.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: "", last: "" };
  if (parts.length === 1) return { first: parts[0], last: "" };
  return { first: parts[0], last: parts[parts.length - 1] };
}

/**
 * Compare two names with fuzzy matching
 */
function namesSimilar(name1: string, name2: string): number {
  const n1 = normalizeName(name1);
  const n2 = normalizeName(name2);
  if (n1 === n2) return 1.0;

  const parts1 = extractNameParts(name1);
  const parts2 = extractNameParts(name2);

  // Same last name is a strong signal
  if (parts1.last && parts2.last) {
    const lastSim = stringSimilarity(parts1.last, parts2.last);
    const firstSim = stringSimilarity(parts1.first, parts2.first);
    if (lastSim > 0.85 && firstSim > 0.6) return (lastSim + firstSim) / 2;
    // First name initial match
    if (
      lastSim > 0.85 &&
      parts1.first[0] === parts2.first[0]
    )
      return 0.75;
  }

  return stringSimilarity(n1, n2);
}

/**
 * Normalize firm name for comparison
 */
function normalizeFirmName(firm: string): string {
  return firm
    .toLowerCase()
    .replace(
      /,?\s*(llc|l\.l\.c|pllc|p\.l\.l\.c|pc|p\.c|psc|p\.s\.c|inc|ltd|lp|llp)\.?$/gi,
      ""
    )
    .replace(/\s*(law\s+)?(offices?|firm|group|associates?|attorneys?)\s*/gi, " ")
    .replace(/[^a-z0-9\s&]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Compare two firm names
 */
function firmsSimilar(firm1: string, firm2: string): number {
  const n1 = normalizeFirmName(firm1);
  const n2 = normalizeFirmName(firm2);
  if (n1 === n2) return 1.0;
  return stringSimilarity(n1, n2);
}

/**
 * Extract the email domain
 */
function getDomain(email: string): string {
  const parts = email.toLowerCase().split("@");
  return parts.length > 1 ? parts[1] : "";
}

/**
 * Extract the email prefix (local part)
 */
function getPrefix(email: string): string {
  return email.toLowerCase().split("@")[0];
}

/**
 * Check if an email is a general/non-personal email
 */
function isGeneralEmail(email: string): boolean {
  const prefix = getPrefix(email);
  return GENERAL_EMAIL_PREFIXES.some(
    (gp) => prefix === gp || prefix.startsWith(gp + ".")
  );
}

/**
 * Check if an email has a general consumer domain
 */
function isGeneralDomain(email: string): boolean {
  return GENERAL_DOMAINS.includes(getDomain(email));
}

/**
 * Check if an email prefix likely matches a person's name
 */
function emailMatchesName(
  email: string,
  firstName: string,
  lastName: string
): boolean {
  const prefix = getPrefix(email).replace(/[^a-z]/g, "");
  const first = firstName.toLowerCase().replace(/[^a-z]/g, "");
  const last = lastName.toLowerCase().replace(/[^a-z]/g, "");

  if (!first || !last) return false;

  // Common patterns: jsmith, johnsmith, john.smith, j.smith, smithj, etc.
  const patterns = [
    first + last,
    first[0] + last,
    first + last[0],
    last + first[0],
    first,
    last,
    first[0] + "." + last,
    first + "." + last,
    last + first,
    first[0] + last[0],
  ];

  return patterns.some(
    (p) => prefix === p || prefix.includes(last) || prefix.includes(first)
  );
}

/**
 * Detect if an email appears to be for an assistant (doesn't match the contact name)
 */
function isAssistantEmail(
  email: string,
  firstName: string,
  lastName: string
): boolean {
  if (isGeneralEmail(email)) return false;
  if (isGeneralDomain(email)) return false;
  const prefix = getPrefix(email).replace(/[^a-z]/g, "");
  const first = firstName.toLowerCase().replace(/[^a-z]/g, "");
  const last = lastName.toLowerCase().replace(/[^a-z]/g, "");

  if (!first || !last || !prefix) return false;

  // If the email prefix doesn't contain any part of the person's name, it's likely an assistant
  const containsFirst = prefix.includes(first) || prefix.includes(first[0]);
  const containsLast = prefix.includes(last);

  return !containsFirst && !containsLast;
}

/**
 * STEP 1: Detect Member vs Member duplicates
 * Groups members that appear to be the same person with different email addresses
 */
export function detectMemberDuplicates(
  members: MemberRecord[]
): DuplicateGroup[] {
  const groups: DuplicateGroup[] = [];
  const processed = new Set<number>();

  for (let i = 0; i < members.length; i++) {
    if (processed.has(members[i].internalId)) continue;

    const group: MemberRecord[] = [members[i]];

    for (let j = i + 1; j < members.length; j++) {
      if (processed.has(members[j].internalId)) continue;

      const a = members[i];
      const b = members[j];

      // Check name similarity
      const nameSim = namesSimilar(a.memberName, b.memberName);
      const firstNameSim = namesSimilar(a.firstName, b.firstName);
      const lastNameSim = namesSimilar(a.lastName, b.lastName);

      // Check firm similarity
      const firmSim = firmsSimilar(a.firmName, b.firmName);

      // Check domain match
      const sameDomain = getDomain(a.email) === getDomain(b.email);

      // Strong match: same domain + similar names
      if (sameDomain && lastNameSim > 0.8 && firstNameSim > 0.5) {
        group.push(b);
        continue;
      }

      // Strong match: very similar firm + very similar names
      if (firmSim > 0.7 && nameSim > 0.7) {
        group.push(b);
        continue;
      }

      // Match: same last name + same domain + first name initial match
      if (
        sameDomain &&
        lastNameSim > 0.85 &&
        a.firstName[0]?.toLowerCase() === b.firstName[0]?.toLowerCase()
      ) {
        group.push(b);
      }
    }

    if (group.length > 1) {
      // Sort by date (newest first)
      group.sort(
        (a, b) =>
          new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime()
      );

      group.forEach((r) => processed.add(r.internalId));

      const analysis = analyzeMemberGroup(group);
      groups.push({
        id: `mg-${group[0].internalId}`,
        records: group,
        ...analysis,
      });
    }
  }

  return groups;
}

/**
 * Analyze a group of duplicate members and determine the best action
 */
function analyzeMemberGroup(records: MemberRecord[]): {
  suggestedAction: DuplicateAction;
  confidence: number;
  reason: string;
  category: DuplicateGroup["category"];
} {
  const newest = records[0]; // Already sorted newest first
  const older = records.slice(1);

  // Check for assistant emails
  for (const record of records) {
    if (isAssistantEmail(record.email, record.firstName, record.lastName)) {
      // Find the record with a matching email
      const personalRecord = records.find(
        (r) =>
          r.internalId !== record.internalId &&
          emailMatchesName(r.email, r.firstName, r.lastName)
      );

      if (personalRecord) {
        return {
          suggestedAction: {
            type: "update_email",
            targetInternalId: record.internalId,
            currentEmail: record.email,
            newEmail: personalRecord.email,
          },
          confidence: 0.9,
          reason: `Email "${record.email}" does not align with ${record.memberName}'s name. Suggests an assistant's email. Recommend updating to "${personalRecord.email}".`,
          category: "assistant_email",
        };
      }
    }
  }

  // Check for name inconsistencies (Jr vs Sr, etc.)
  const hasNameInconsistency = records.some(
    (r, i) =>
      i > 0 &&
      r.lastName.toLowerCase().replace(/[^a-z]/g, "") !==
        records[0].lastName.toLowerCase().replace(/[^a-z]/g, "")
  );

  if (hasNameInconsistency) {
    // Find the record with an email matching the name
    const bestRecord = records.find((r) =>
      emailMatchesName(r.email, r.firstName, r.lastName)
    );

    if (bestRecord) {
      const targetRecord = records.find(
        (r) => r.internalId !== bestRecord.internalId
      );
      if (targetRecord) {
        return {
          suggestedAction: {
            type: "update_email",
            targetInternalId: targetRecord.internalId,
            currentEmail: targetRecord.email,
            newEmail: bestRecord.email,
          },
          confidence: 0.85,
          reason: `Data inconsistency detected in names. "${bestRecord.email}" aligns with the contact name. Recommend updating the mismatched record.`,
          category: "data_inconsistency",
        };
      }
    }
  }

  // Check if names appear to have changed
  const nameChanged =
    namesSimilar(newest.memberName, older[0].memberName) < 0.95 &&
    namesSimilar(newest.lastName, older[0].lastName) < 0.95;

  // Default: defer to newer email
  const target = older[0];
  return {
    suggestedAction: {
      type: "defer_to_newer",
      targetInternalId: target.internalId,
      currentEmail: target.email,
      newEmail: newest.email,
    },
    confidence: 0.8,
    reason: nameChanged
      ? `Attorney's name appears to have changed. Defer to newer email address "${newest.email}" (record from ${newest.dateCreated}).`
      : `Only the email address differs. Defer to newer email address "${newest.email}" (record from ${newest.dateCreated}).`,
    category: nameChanged ? "name_changed" : "email_differs",
  };
}

/**
 * STEP 2: Detect Client vs Member matches
 * Finds members that match client records and determines resolution
 */
export function detectClientMemberMatches(
  members: MemberRecord[],
  clients: ClientRecord[]
): ClientMemberMatch[] {
  const matches: ClientMemberMatch[] = [];

  for (const member of members) {
    for (const client of clients) {
      // Extract client name parts from the "Firm : Name" format
      const clientNamePart = client.name.includes(":")
        ? client.name.split(":").pop()!.trim()
        : client.name;

      const clientParts = extractNameParts(clientNamePart);
      const memberParts = extractNameParts(member.memberName);

      // Check name similarity
      const nameSim = namesSimilar(clientNamePart, member.memberName);
      const lastNameSim = namesSimilar(
        clientParts.last,
        memberParts.last
      );
      const firstNameMatch =
        client.modifiedFirstName.toLowerCase() ===
        member.firstName.toLowerCase();

      // Check domain match
      const sameDomain = getDomain(member.email) === getDomain(client.email);

      // Strong match conditions
      const isMatch =
        (sameDomain && lastNameSim > 0.8 && firstNameMatch) ||
        (sameDomain && nameSim > 0.75) ||
        (lastNameSim > 0.9 && firstNameMatch && sameDomain);

      if (isMatch) {
        const analysis = analyzeClientMemberMatch(member, client);
        matches.push({
          id: `cm-${member.internalId}-${client.internalId}`,
          memberRecord: member,
          clientRecord: client,
          ...analysis,
        });
      }
    }
  }

  return matches;
}

/**
 * Analyze a client-member match and determine the best resolution
 */
function analyzeClientMemberMatch(
  member: MemberRecord,
  client: ClientRecord
): {
  suggestedAction: DuplicateAction;
  confidence: number;
  reason: string;
  category: ClientMemberMatch["category"];
} {
  const memberIsAssistant = isAssistantEmail(
    member.email,
    member.firstName,
    member.lastName
  );
  const clientIsGeneral = isGeneralEmail(client.email);
  const memberIsGeneral = isGeneralEmail(member.email);
  const memberEmailBetter =
    emailMatchesName(member.email, member.firstName, member.lastName) &&
    !emailMatchesName(client.email, member.firstName, member.lastName);

  // Assistant email on member side
  if (memberIsAssistant) {
    return {
      suggestedAction: {
        type: "defer_to_client",
        targetInternalId: member.internalId,
        currentEmail: member.email,
        newEmail: client.email,
      },
      confidence: 0.9,
      reason: `Member email "${member.email}" does not align with ${member.memberName}'s name (likely assistant). Defer to client database.`,
      category: "assistant_email",
    };
  }

  // Both are general emails
  if (clientIsGeneral && memberIsGeneral) {
    return {
      suggestedAction: {
        type: "defer_to_client",
        targetInternalId: member.internalId,
        currentEmail: member.email,
        newEmail: client.email,
      },
      confidence: 0.75,
      reason: `Both addresses are general email boxes. Defer to Client database to bring contacts into alignment.`,
      category: "general_email",
    };
  }

  // Member has better email but we still defer to client
  if (memberEmailBetter && !clientIsGeneral) {
    return {
      suggestedAction: {
        type: "defer_to_client",
        targetInternalId: member.internalId,
        currentEmail: member.email,
        newEmail: client.email,
      },
      confidence: 0.7,
      reason: `Member record may have a more personal email, but we defer to the Client database for consistency.`,
      category: "better_member_email",
    };
  }

  // Default: email mismatch, defer to client
  return {
    suggestedAction: {
      type: "defer_to_client",
      targetInternalId: member.internalId,
      currentEmail: member.email,
      newEmail: client.email,
    },
    confidence: 0.8,
    reason: `Positively identified match with email mismatch. Defer to client database.`,
    category: "email_mismatch",
  };
}

/**
 * Check if a member's email is identical to any client email (for filtering)
 */
export function memberMatchesClientEmail(
  member: MemberRecord,
  clients: ClientRecord[]
): boolean {
  const memberEmail = member.email.toLowerCase();
  return clients.some((c) => c.email.toLowerCase() === memberEmail);
}

/**
 * Filter out members with general domains
 */
export function hasGeneralDomain(email: string): boolean {
  return isGeneralDomain(email);
}

/**
 * Filter out general email addresses
 */
export function hasGeneralPrefix(email: string): boolean {
  return isGeneralEmail(email);
}
