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
 * Lifted from the mono-repo and trimmed to the tables this rung creates (the learning records and
 * the calendar arrive with analytics, at rung 10). Ladder change: each entry names the table as the migrations create it. Upstream
 * the inventory says `connect_users`, `connect_profiles` and `connect_courses` for tables called
 * `tutors-connect-users`, `tutors-connect-profiles` and `tutors-connect-courses`, and lists columns
 * (`bio`, `email` on profiles) those tables do not have, so nothing could check it. Here a Rule
 * (`@rule-0041`) holds it to the schema: every table has an entry and every column it names exists.
 * So upstream's `connect_latest` is `tutors-connect-latest`, which keys a student by `student_id`
 * (their GitHub login) and keeps their name and picture inside `payload`, and upstream's
 * `realtime_presence`, which no table holds, becomes the three tables of Tutors Live's daily
 * budget, of which one, `realtime_watchers`, names a Live tab by a random id and no person.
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
  },
  {
    table: "tutors-connect-latest",
    description: "The learning object each student who shares presence opened last, per course: the online list and Tutors Live read it",
    piiFields: ["student_id", "payload"],
    legalBasis: "Consent (sharing presence, which the reader can turn off in the profile menu)",
    retentionNote: "Overwritten on each visit",
    consentRequired: true
  },
  {
    table: "whiteboard_scenes",
    description: "A whiteboard's saved drawing: the shared board of a learning object, or one student's own copy",
    piiFields: ["room_id"],
    legalBasis: "Legitimate interest (the student's own work)",
    retentionNote: "Retained until the course or the student asks for it to be removed",
    consentRequired: false
  },
  {
    table: "realtime_settings",
    description: "Tutors Live's daily Realtime budget and when it slows and pauses",
    piiFields: [],
    legalBasis: "Legitimate interest (service operation)",
    retentionNote: "One row, retained",
    consentRequired: false
  },
  {
    table: "realtime_budget",
    description: "Realtime messages Tutors Live's publishing spent each day",
    piiFields: [],
    legalBasis: "Legitimate interest (service operation)",
    retentionNote: "One row a day, retained",
    consentRequired: false
  },
  {
    table: "realtime_watchers",
    description: "Which Tutors Live tabs watch which feed, by a random id per tab",
    piiFields: [],
    legalBasis: "Legitimate interest (service operation)",
    retentionNote: "Ignored 90 seconds after the tab last reported, and deleted at the next publish",
    consentRequired: false
  }
];
