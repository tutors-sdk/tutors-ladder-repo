export interface DataInventoryEntry {
  table: string;
  description: string;
  piiFields: string[];
  legalBasis: string;
  retentionNote: string;
  consentRequired: boolean;
}

/**
 * Every table the reader stores data in, what in it identifies a person, and on what basis.
 *
 * Lifted from the mono-repo and trimmed to the tables this rung creates (the learning records,
 * calendar, latest-activity and presence entries arrive with the rungs that write them: presence at 8,
 * analytics at 10). Ladder change: each entry names the table as the migrations create it. Upstream
 * the inventory says `connect_users`, `connect_profiles` and `connect_courses` for tables called
 * `tutors-connect-users`, `tutors-connect-profiles` and `tutors-connect-courses`, and lists columns
 * (`bio`, `email` on profiles) those tables do not have, so nothing could check it. Here a Rule
 * (`@rule-0041`) holds it to the schema: every table has an entry and every column it names exists.
 */
export const dataInventory: DataInventoryEntry[] = [
  {
    table: "tutors-connect-users",
    description: "Who has signed in: the GitHub identity, refreshed at each sign-in",
    piiFields: ["github_id", "full_name", "email", "avatar_url"],
    legalBasis: "Legitimate interest (authentication)",
    retentionNote: "Retained while account is active",
    consentRequired: false
  },
  {
    table: "tutors-connect-profiles",
    description: "The courses a signed-in reader has visited, for their own list of courses",
    piiFields: ["tutorId"],
    legalBasis: "Legitimate interest (the reader's own course list)",
    retentionNote: "Retained while account is active, deletable on request",
    consentRequired: false
  },
  {
    table: "tutors-connect-courses",
    description: "The public catalogue: each published course, how often it is visited",
    piiFields: [],
    legalBasis: "Legitimate interest (course catalogue)",
    retentionNote: "Retained while the course is published",
    consentRequired: false
  },
  {
    table: "tutors_content_locks",
    description: "Content an educator has locked, and which educator locked it",
    piiFields: ["locked_by"],
    legalBasis: "Legitimate interest (course administration)",
    retentionNote: "Retained while the lock is in place",
    consentRequired: false
  }
];
