/**
 * The Realtime messages the release records are the messages the server sends.
 *
 * `pnpm release:record` writes what `RealtimeMessages` says each event carries
 * (tools/release/realtime.ts), and `release:check` compares the next release with it. That is only
 * worth something if the interface is what goes out. The reader's server builds the one broadcast,
 * `lo-event`, in `parseLiveActivity`, copying field by field what may reach Tutors Live. So this
 * builds the fullest event the server accepts and holds its fields, and each one's type, to the
 * contract's: a field the server starts to send without the interface saying so, or one the
 * interface names and the server drops, fails here first.
 */
import { describe, expect, it } from "vitest";
import { parseLiveActivity } from "../../src/services/community/src/services/live-activity.server.ts";
import { ROOT } from "../../tools/release/check.ts";
import { realtimeContract } from "../../tools/release/realtime.ts";

/** Every field of a value, `outer.inner` for the fields of an object inside it, with the JSON type found there. */
function fieldsOf(value: Record<string, unknown>, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, inner] of Object.entries(value)) {
    const name = prefix ? `${prefix}.${key}` : key;
    out[name] = typeof inner;
  }
  return out;
}

/** The type the contract records, as the JSON type a receiver finds: `string?` is a string when it is there. */
const jsonType = (recorded: string) => ({ string: "string", boolean: "boolean", number: "number" })[recorded.replace(/\?$/, "")] ?? "object";

describe("the lo-event broadcast", () => {
  const full = {
    courseId: "course-one",
    courseUrl: "course-one.netlify.app",
    courseTitle: "Course One",
    loRoute: "/lab/course-one/lab-01",
    title: "Lab 1",
    img: "https://example.org/lab.png",
    icon: { type: "fluent:beaker", color: "info" },
    isPrivate: false,
    type: "lab",
    user: { id: "student", fullName: "A Student", avatar: "https://example.org/a.png", sentiment: "happy" }
  };

  it("carries exactly the fields RealtimeMessages names, each of the type it names", () => {
    const record = parseLiveActivity(JSON.stringify(full));
    if (typeof record === "string") throw new Error(record);
    const { user, ...rest } = record as unknown as Record<string, unknown> & { user: Record<string, unknown> };
    const sent = { ...fieldsOf(rest), ...fieldsOf(user, "user") };
    const recorded = realtimeContract(ROOT)["lo-event"]!;
    expect(Object.keys(sent).sort()).toEqual(Object.keys(recorded).sort());
    expect(sent).toEqual(Object.fromEntries(Object.entries(recorded).map(([field, type]) => [field, jsonType(type)])));
  });

  it("leaves out a field the contract does not name, whatever the browser sends", () => {
    const record = parseLiveActivity(JSON.stringify({ ...full, email: "student@example.org", user: { ...full.user, email: "student@example.org" } }));
    expect(JSON.stringify(record)).not.toContain("email");
  });
});
