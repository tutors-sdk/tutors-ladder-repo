/**
 * Binds tests/bdd/features/access.feature.
 *
 * The routes are the reader's own handlers, called as SvelteKit calls them (tests/security/support/
 * reader.ts), over a migrated PGlite reached through supabase-js and a PostgREST-shaped server. The
 * course host is a server of the test's own, listed in PRIVATE_COURSE_HOSTS as an operator would.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { afterAll, expect, vi } from "vitest";
import { call, people, rows, startReader, type Answer, type Reader, type Who } from "../../security/support/reader.ts";
import { actorLogin, CookieJar, identityHandle, send, signIn, useStandInGithub } from "../../security/support/identity.ts";
import { signInRequest } from "../support/reader-oauth.mjs";

const feature = await loadFeature("tests/bdd/features/access.feature");

vi.setConfig({ testTimeout: 30_000 });
await useStandInGithub();
const reader: Reader = await startReader();
// The routes read their configuration on first use, so they are imported once the reader is configured.
const me = await import("../../../src/apps/reader/src/routes/api/me/+server.ts");
const profile = await import("../../../src/apps/reader/src/routes/api/profile/+server.ts");
const visit = await import("../../../src/apps/reader/src/routes/api/courses/visit/+server.ts");
const locks = await import("../../../src/apps/reader/src/routes/api/courses/[courseid]/locks/+server.ts");

const TABLES = ["tutors-connect-users", "tutors-connect-profiles", "tutors-connect-courses", "tutors_content_locks"];

async function everything(): Promise<string> {
  const all: Record<string, unknown> = {};
  for (const table of TABLES) all[table] = await rows(reader.db, table);
  return JSON.stringify(all);
}

async function emptyTables(): Promise<void> {
  for (const table of TABLES) await reader.db.exec(`delete from public."${table}"`);
}

const whoIs = (text: string): Who => (text === "nobody" ? "anonymous" : (JSON.parse(text) as Who));

const COURSES: Record<string, () => string> = {
  "the lecturer's course": () => reader.courseA,
  "another lecturer's course": () => reader.courseB,
  "a course on an unknown host": () => "localhost:9"
};

const lockRoute = (course: string, topic: string) => `/topic/${course}/${topic}`;

// Once the whole feature has run (the feature's own after-all hook runs per Rule).
afterAll(() => reader.close());

describeFeature(feature, ({ Rule, BeforeEachScenario }) => {
  let answer: Answer;
  let before: string;

  BeforeEachScenario(async () => {
    await emptyTables();
    reader.courses.down(false);
    before = await everything();
  });

  const lock = async (who: Who, course: string, topic: string, locked = true, extra: Record<string, unknown> = {}) => {
    answer = await call(locks.PUT, { who, params: { courseid: course }, body: { loRoute: lockRoute(course, topic), locked, ...extra } });
  };

  Rule(
    "If a request to the data API carries no verified session, then the reader's server shall answer 401 and change nothing, and what a signed-in request changes shall be keyed by the session's login, never by a login in the request.",
    ({ RuleScenario, RuleScenarioOutline }) => {
      RuleScenarioOutline("nobody asks <method> <route>", ({ Given, When, Then, And }, variables) => {
        Given("the reader's server with a database", () => {});
        When("nobody calls <method> <route>", async () => {
          const handler = { "/api/me": me, "/api/profile": profile }[variables.route as "/api/me" | "/api/profile"][variables.method as "GET" | "PUT"];
          const body = variables.method === "PUT" ? (variables.route === "/api/me" ? { sentiment: "fine" } : { courseVisits: [{ id: "x" }] }) : undefined;
          answer = await call(handler, { who: "anonymous", method: variables.method, body });
        });
        Then("the answer shall be 401", () => {
          expect(answer.status).toBe(401);
        });
        And("no table shall have changed", async () => {
          expect(await everything()).toBe(before);
        });
      });

      RuleScenario("a student who names someone else changes only their own row", ({ Given, When, And, Then }) => {
        Given("the reader's server with a database", () => {});
        When('{string} saves their details with a body that names {string}', async (_ctx, who: string, other: string) => {
          answer = await call(me.PUT, { who: who as Who, body: { github_id: other, login: other, full_name: "Someone Else", email: `${other}@example.com` } });
          expect(answer.status).toBe(204);
        });
        And('{string} saves a course list with a body that names {string}', async (_ctx, who: string, other: string) => {
          answer = await call(profile.PUT, { who: who as Who, body: { tutorId: other, login: other, courseVisits: [{ id: "a-course" }] } });
          expect(answer.status).toBe(204);
        });
        Then('{string} shall hold one row, for {string}, with the session\'s name and email', async (_ctx, table: string, who: string) => {
          const found = await rows(reader.db, table);
          expect(found).toHaveLength(1);
          const person = people[who as keyof typeof people];
          expect(found[0]).toMatchObject({ github_id: person.login, full_name: person.name, email: person.email });
        });
        And('{string} shall hold one row, for {string}', async (_ctx, table: string, who: string) => {
          const found = await rows(reader.db, table);
          expect(found.map((row) => row.tutorId)).toEqual([who]);
        });
      });
    }
  );

  Rule(
    "If anyone but an educator listed in a course's own published tutors.json asks to lock or unlock its content, then the reader's server shall refuse, and record nothing.",
    ({ RuleScenario, RuleScenarioOutline }) => {
      RuleScenarioOutline("<who> locks a topic of <course>", ({ Given, When, Then, And }, variables) => {
        Given("the reader's server with a database", () => {});
        When('<who> locks "topic-01" in <course>', async () => {
          await lock(whoIs(variables.who), COURSES[variables.course]!(), "topic-01");
        });
        Then("the answer shall be <status>", () => {
          expect(answer.status).toBe(Number(variables.status));
        });
        And("the locks table shall hold <rows> rows", async () => {
          expect(await rows(reader.db, "tutors_content_locks")).toHaveLength(Number(variables.rows));
        });
      });

      RuleScenario("the lock records who made it from the session", ({ Given, When, Then }) => {
        Given("the reader's server with a database", () => {});
        When('{string} locks {string} in the lecturer\'s course with a body that says it was locked by {string}', async (_ctx, who: string, topic: string, claimed: string) => {
          await lock(who as Who, reader.courseA, topic, true, { locked_by: claimed, lockedBy: claimed, login: claimed });
          expect(answer.status).toBe(200);
        });
        Then('the lock on {string} shall be locked by {string}', async (_ctx, topic: string, who: string) => {
          const found = await rows(reader.db, "tutors_content_locks");
          expect(found).toEqual([expect.objectContaining({ course_id: reader.courseA, lo_route: lockRoute(reader.courseA, topic), locked: true, locked_by: who })]);
        });
      });

      RuleScenario("an unlock is a change of the same lock", ({ Given, When, And, Then }) => {
        Given("the reader's server with a database", () => {});
        When('{string} locks {string} in the lecturer\'s course', async (_ctx, who: string, topic: string) => {
          await lock(who as Who, reader.courseA, topic, true);
          expect(answer.status).toBe(200);
        });
        And('{string} unlocks {string} in the lecturer\'s course', async (_ctx, who: string, topic: string) => {
          await lock(who as Who, reader.courseA, topic, false);
          expect(answer.status).toBe(200);
        });
        Then('the lock on {string} shall be unlocked', async (_ctx, topic: string) => {
          const found = await rows(reader.db, "tutors_content_locks");
          expect(found.find((row) => row.lo_route === lockRoute(reader.courseA, topic))?.locked).toBe(false);
        });
        And("the locks table shall hold {int} rows", async (_ctx, count: number) => {
          expect(await rows(reader.db, "tutors_content_locks")).toHaveLength(count);
        });
      });

      RuleScenario("the course's host cannot be read", ({ Given, And, When, Then }) => {
        Given("the reader's server with a database", () => {});
        And("the course host is down", () => {
          reader.courses.down(true);
        });
        When('{string} locks {string} in the lecturer\'s course', async (_ctx, who: string, topic: string) => {
          // A course whose educators this server has never read: no copy to fall back on.
          await lock(who as Who, reader.courseUnread, topic);
        });
        Then("the answer shall be {int}", (_ctx, status: number) => {
          expect(answer.status).toBe(status);
        });
        And("the locks table shall hold {int} rows", async (_ctx, count: number) => {
          expect(await rows(reader.db, "tutors_content_locks")).toHaveLength(count);
        });
      });
    }
  );

  Rule(
    "If a write's body is not JSON, is too large, or holds a value the route does not accept, then the reader's server shall refuse it with a 4xx answer and change nothing.",
    ({ RuleScenarioOutline }) => {
      const LOCK_BODIES: Record<string, () => { body: unknown; contentType?: string; courseid?: string }> = {
        "a form instead of JSON": () => ({ body: "loRoute=%2Ftopic&locked=true", contentType: "application/x-www-form-urlencoded" }),
        "text instead of JSON": () => ({ body: '{"loRoute":"/topic/x/topic-01","locked":true}', contentType: "text/plain" }),
        "malformed JSON": () => ({ body: '{"loRoute": "/topic/x/topic-01", "locked": tru' }),
        "a list instead of an object": () => ({ body: "[]" }),
        "a body over 64 KB": () => ({ body: { loRoute: "/topic/x/topic-01", locked: true, padding: "x".repeat(65 * 1024) } }),
        '"locked" as a string': () => ({ body: { loRoute: "/topic/x/topic-01", locked: "true" } }),
        "no loRoute": () => ({ body: { locked: true } }),
        "a loRoute with a space in it": () => ({ body: { loRoute: "/topic/x/topic 01", locked: true } }),
        "a course id that climbs a folder": () => ({ body: { loRoute: "/topic/x/topic-01", locked: true }, courseid: "..%2Fsecrets" })
      };
      RuleScenarioOutline("the lecturer sends <what> to the lock route", ({ Given, When, Then, And }, variables) => {
        Given("the reader's server with a database", () => {});
        When('{string} sends <what> to the lock route', async (_ctx, who: string) => {
          const sent = LOCK_BODIES[variables.what]!();
          answer = await call(locks.PUT, { who: who as Who, params: { courseid: sent.courseid ?? reader.courseA }, body: sent.body, contentType: sent.contentType });
        });
        Then("the answer shall be <status>", () => {
          expect(answer.status).toBe(Number(variables.status));
        });
        And("no table shall have changed", async () => {
          expect(await everything()).toBe(before);
        });
      });

      const STUDENT_SENDS: Record<string, () => Promise<Answer>> = {
        "a sentiment that is not one of the list": () => call(me.PUT, { who: "student", body: { sentiment: "furious" } }),
        'an online status of "away"': () => call(me.PUT, { who: "student", body: { onlineStatus: "away" } }),
        "a course list that is not a list": () => call(profile.PUT, { who: "student", body: { courseVisits: { id: "x" } } }),
        "a course visit with no course id": () => call(visit.POST, { who: "student", method: "POST", body: { courseRecord: {} } })
      };
      RuleScenarioOutline("a student sends <what>", ({ Given, When, Then, And }, variables) => {
        Given("the reader's server with a database", () => {});
        When('{string} sends <what>', async () => {
          answer = await STUDENT_SENDS[variables.what]!();
        });
        Then("the answer shall be 400", () => {
          expect(answer.status).toBe(400);
        });
        And("no table shall have changed", async () => {
          expect(await everything()).toBe(before);
        });
      });
    }
  );

  Rule("If a request that would change something comes from a page on another origin, then the reader's server shall refuse it.", ({ RuleScenario, RuleScenarioOutline }) => {
    const CROSS_SITE: Record<string, { body: string; contentType: string }> = {
      "a form": { body: "loRoute=%2Ftopic%2Fx%2Ftopic-01&locked=true", contentType: "application/x-www-form-urlencoded" },
      "plain text": { body: '{"loRoute":"/topic/x/topic-01","locked":true}', contentType: "text/plain" },
      "a multipart form": { body: '--b\r\nContent-Disposition: form-data; name="locked"\r\n\r\ntrue\r\n--b--', contentType: "multipart/form-data; boundary=b" }
    };
    RuleScenarioOutline("another site posts <kind> to the lock route", ({ Given, When, Then, And }, variables) => {
      Given("the reader's server with a database", () => {});
      When("a page on another site makes the lecturer's browser post <kind> to the lock route", async () => {
        const sent = CROSS_SITE[variables.kind]!;
        // The lecturer's cookie goes with it, so the identity handle has set the lecturer as the actor.
        answer = await call(locks.PUT, { who: "lecturer", params: { courseid: reader.courseA }, body: sent.body, contentType: sent.contentType });
      });
      Then("the answer shall be 415", () => {
        expect(answer.status).toBe(415);
      });
      And("no table shall have changed", async () => {
        expect(await everything()).toBe(before);
      });
    });

    RuleScenario("no route lets another origin read its answer", ({ Given, When, Then }) => {
      let headers: Headers;
      Given("the reader's server with a database", () => {});
      When('{string} locks {string} in the lecturer\'s course', async (_ctx, who: string, topic: string) => {
        const event = {
          locals: { actor: people[who as keyof typeof people] },
          params: { courseid: reader.courseA },
          request: new Request("http://reader.test/api", { method: "PUT", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: JSON.stringify({ loRoute: lockRoute(reader.courseA, topic), locked: true }) })
        };
        const response = await locks.PUT(event as never);
        expect(response.status).toBe(200);
        headers = response.headers;
      });
      Then("the answer shall carry no access-control header", () => {
        expect([...headers.keys()].filter((name) => name.startsWith("access-control-"))).toEqual([]);
        // And no route answers the browser's question before a cross-origin JSON request.
        for (const module of [me, profile, visit, locks]) expect(Object.keys(module)).not.toContain("OPTIONS");
      });
    });

    RuleScenario("another site starts a sign-in", ({ Given, When, Then }) => {
      let status = 0;
      const handle = identityHandle();
      Given("the reader's server with the stand-in GitHub", () => {});
      When("a page on another site starts a GitHub sign-in", async () => {
        const start = signInRequest("/");
        status = (await send(handle, new CookieJar(), start.path, { method: "POST", json: start.json, origin: "https://evil.example" })).response.status;
      });
      Then("the sign-in shall be refused with 403", () => {
        expect(status).toBe(403);
      });
    });

    RuleScenario("a signed-in reader tries to change their login", ({ Given, When, And, Then }) => {
      const handle = identityHandle();
      const jar = new CookieJar();
      let status = 0;
      Given("the reader's server with the stand-in GitHub", () => {});
      When('{string} signs in with GitHub', async (_ctx, login: string) => {
        await signIn(handle, jar, login);
      });
      And('the student asks to change their login to {string}', async (_ctx, login: string) => {
        status = (await send(handle, jar, "/api/auth/update-user", { method: "POST", json: { login, githubId: "1002" } })).response.status;
      });
      Then("the change shall be refused with 403", () => {
        expect(status).toBe(403);
      });
      And('GET /actor shall answer {string}', async (_ctx, login: string) => {
        expect(await actorLogin(handle, jar)).toBe(login);
      });
    });
  });

  Rule(
    "When a browser reports a visit to a course, the reader's server shall count it only for a course it finds published on a host it may read, with the course's title taken from the course itself.",
    ({ RuleScenario }) => {
      RuleScenario("a visit with a made-up title", ({ Given, When, Then, And }) => {
        Given("the reader's server with a database", () => {});
        When('nobody reports a visit to the lecturer\'s course titled {string}', async (_ctx, title: string) => {
          answer = await call(visit.POST, { who: "anonymous", method: "POST", body: { courseId: reader.courseA, courseRecord: { title, credits: "Me", private: false } } });
        });
        Then("the answer shall be {int}", (_ctx, status: number) => {
          expect(answer.status).toBe(status);
        });
        And("the catalogue shall list the lecturer's course with its own title", async () => {
          const found = await rows(reader.db, "tutors-connect-courses");
          expect(found).toHaveLength(1);
          expect(found[0]).toMatchObject({ course_id: reader.courseA, visit_count: 1 });
          expect((found[0]!.course_record as { title: string }).title).toBe("Course home");
        });
      });

      RuleScenario("a visit to a course on an unknown host", ({ Given, When, Then, And }) => {
        Given("the reader's server with a database", () => {});
        When("nobody reports a visit to a course on an unknown host", async () => {
          answer = await call(visit.POST, { who: "anonymous", method: "POST", body: { courseId: "example.org", courseRecord: {} } });
        });
        Then("the answer shall be {int}", (_ctx, status: number) => {
          expect(answer.status).toBe(status);
        });
        And("no table shall have changed", async () => {
          expect(await everything()).toBe(before);
        });
      });
    }
  );
});
