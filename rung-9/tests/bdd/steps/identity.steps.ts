/**
 * Binds tests/bdd/features/identity.feature.
 *
 * Sign-in runs through the identity handle hooks.server.ts installs, with the stand-in GitHub in this
 * process (tests/security/support/identity.ts). The production-mode refusal runs the real tool in a
 * child process and watches it exit.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { spawnSync } from "node:child_process";
import { expect, vi } from "vitest";
import { variables } from "@tutors/app-config/env";
import { setLockStore, rbacService } from "@tutors/rbac";
import { dataApi } from "@tutors/data-api";
import { tutorsId } from "@tutors/runes";
import { rootData } from "../../../src/apps/reader/src/lib/root-data.ts";
import { readerLockStore } from "../../../src/apps/reader/src/lib/lock-store.ts";
import { setPublicEnv } from "../../support/app-env-public.ts";
import { actorLogin, CookieJar, identityHandle, send, signIn, useStandInGithub, ORIGIN } from "../../security/support/identity.ts";
import { isSessionCookie } from "../support/reader-oauth.mjs";

const feature = await loadFeature("tests/bdd/features/identity.feature");

await useStandInGithub();
vi.setConfig({ testTimeout: 30_000 });

const validate = (name: string, value: string | undefined) =>
  (variables as unknown as Record<string, { schema: { "~standard": { validate: (v: unknown) => { value: unknown } } } }>)[name]!.schema["~standard"].validate(value).value;

describeFeature(feature, ({ Rule, AfterEachScenario }) => {
  let handle = identityHandle();
  let jar = new CookieJar();
  let requests: string[] = [];
  let lockResult: unknown;
  let signedIn: Awaited<ReturnType<typeof rootData>>;
  let actor: unknown;
  let child: ReturnType<typeof spawnSync>;
  let loadFailure: Error | undefined;

  AfterEachScenario(() => {
    vi.unstubAllGlobals();
    setPublicEnv({});
    jar = new CookieJar();
  });

  const theServerWithStandInGithub = () => {
    handle = identityHandle();
    jar = new CookieJar();
  };

  Rule("Where anonymous mode is on, which it is unless PUBLIC_ANON_MODE says otherwise, the reader shall ask no server who is reading and send nothing to one to save.", ({ RuleScenario }) => {
    RuleScenario("an unconfigured reader is anonymous", ({ Given, Then, And }) => {
      Given("the reader's declared environment", () => {
        expect(Object.keys(variables)).toContain("PUBLIC_ANON_MODE");
      });
      Then("an unset PUBLIC_ANON_MODE shall read as {string}", (_ctx, expected: string) => {
        expect(validate("PUBLIC_ANON_MODE", undefined)).toBe(expected);
      });
      And("a PUBLIC_ANON_MODE of {string} shall read as {string}", (_ctx, given: string, expected: string) => {
        expect(validate("PUBLIC_ANON_MODE", given)).toBe(expected);
      });
    });

    RuleScenario("an anonymous reader asks nobody", ({ Given, When, Then, And }) => {
      Given("an anonymous reader whose every request fails the test", () => {
        setPublicEnv({});
        requests = [];
        vi.stubGlobal("fetch", (input: RequestInfo | URL) => {
          requests.push(String(input));
          return Promise.reject(new Error("an anonymous reader made a request"));
        });
        setLockStore(readerLockStore);
      });
      When("the reader starts, reports a visit and saves a lock", async () => {
        signedIn = await rootData({ anonymous: true, cookie: "", fetch: globalThis.fetch });
        await dataApi.reportCourseVisit({ courseId: "localhost:5173", courseRecord: {} });
        await dataApi.saveMe({});
        lockResult = await readerLockStore.upsertLock("localhost:5173", "/topic/localhost:5173/topic-01", true);
      });
      Then("no request shall have been made", () => {
        expect(requests).toEqual([]);
      });
      And("nobody shall be signed in", () => {
        expect(signedIn.actor).toBeNull();
        expect(signedIn.loggedIn).toBe(false);
        expect(tutorsId.value).toBeNull();
        expect(rbacService.isEducator).toBe(false);
      });
      And("the lock shall be kept in this browser only", () => {
        expect(lockResult).toBe("unavailable");
      });
    });

    RuleScenario("an anonymous server signs nobody in", ({ Given, When, Then }) => {
      Given("the reader's server in anonymous mode", () => {
        handle = identityHandle({ enabled: false });
      });
      When("a request arrives carrying a session cookie made with the test secret", async () => {
        // A real session, made by a signed-in server with the same secret.
        const signedInServer = identityHandle();
        await signIn(signedInServer, jar, "lecturer");
        expect(jar.sessionCookies().length).toBeGreaterThan(0);
        actor = (await send(handle, jar, "/actor")).actor;
      });
      Then("the server shall treat it as nobody's", () => {
        expect(actor).toBeNull();
      });
    });
  });

  Rule("When a reader signs in with GitHub, the reader's server shall keep a session that names their GitHub login, and name only that reader to the browser.", ({ RuleScenario, RuleScenarioOutline }) => {
    RuleScenarioOutline("<login> signs in", ({ Given, When, Then, And }, variables) => {
      let sessionActor: { login: string; subject: string } | null = null;
      Given("the reader's server with the stand-in GitHub", theServerWithStandInGithub);
      When('"<login>" signs in with GitHub', async () => {
        await signIn(handle, jar, variables.login);
      });
      Then('the session shall name "<login>"', async () => {
        sessionActor = (await send(handle, jar, "/")).actor as typeof sessionActor;
        expect(sessionActor?.login).toBe(variables.login);
        expect(sessionActor?.subject).toMatch(/^github:\d+$/);
      });
      And('GET /actor shall answer "<login>"', async () => {
        expect(await actorLogin(handle, jar)).toBe(variables.login);
      });
    });

    RuleScenario("a cookie changed in the browser is nobody", ({ Given, When, And, Then }) => {
      Given("the reader's server with the stand-in GitHub", theServerWithStandInGithub);
      When('{string} signs in with GitHub', async (_ctx, login: string) => {
        await signIn(handle, jar, login);
      });
      And("the browser changes one character of the session cookie", () => {
        for (const name of jar.sessionCookies()) {
          const value = jar.cookies.get(name)!;
          const at = Math.floor(value.length / 2);
          jar.cookies.set(name, value.slice(0, at) + (value[at] === "A" ? "B" : "A") + value.slice(at + 1));
        }
      });
      Then("GET /actor shall answer nobody", async () => {
        expect(await actorLogin(handle, jar)).toBeNull();
      });
    });

    RuleScenario("a session made with another secret is nobody", ({ Given, When, Then }) => {
      Given("the reader's server with the stand-in GitHub", theServerWithStandInGithub);
      When('a session for {string} is made by a server with another secret', async (_ctx, login: string) => {
        await signIn(identityHandle({ secret: "another-server-entirely-with-its-own-32-char-secret" }), jar, login);
        expect(jar.sessionCookies().length).toBeGreaterThan(0);
      });
      Then("GET /actor shall answer nobody", async () => {
        expect(await actorLogin(handle, jar)).toBeNull();
      });
    });
  });

  Rule("When a signed-in reader signs out, the reader's server shall clear the session's cookies, so that the browser's next request is nobody's.", ({ RuleScenario }) => {
    RuleScenario("the student signs out", ({ Given, When, And, Then }) => {
      let before: string[] = [];
      Given("the reader's server with the stand-in GitHub", theServerWithStandInGithub);
      When('{string} signs in with GitHub', async (_ctx, login: string) => {
        await signIn(handle, jar, login);
        before = jar.sessionCookies();
        expect(before.length).toBeGreaterThan(0);
      });
      And("the student signs out", async () => {
        const { response } = await send(handle, jar, "/api/auth/sign-out", { method: "POST", json: {} });
        expect(response.status).toBe(200);
      });
      Then("the server shall have cleared every session cookie", () => {
        for (const name of before) expect(jar.cleared, name).toContain(name);
        expect(jar.sessionCookies()).toEqual([]);
        expect([...jar.cookies.keys()].filter(isSessionCookie)).toEqual([]);
      });
      And("GET /actor with the browser's remaining cookies shall answer nobody", async () => {
        expect(await actorLogin(handle, jar)).toBeNull();
      });
    });
  });

  Rule("If the signed-in development server or the stand-in GitHub is started outside test mode, then tutors shall refuse to start it.", ({ RuleScenario }) => {
    RuleScenario("pnpm dev:signed-in in production mode", ({ When, Then, And }) => {
      When("`pnpm dev:signed-in` starts with NODE_ENV {string}", (_ctx, mode: string) => {
        child = spawnSync(process.execPath, ["tools/dev-signed-in.ts"], { env: { ...process.env, NODE_ENV: mode }, encoding: "utf8", timeout: 20_000 });
      });
      Then("it shall exit with an error that names production mode", () => {
        expect(child.status).toBe(1);
        expect(String(child.stderr)).toContain("NODE_ENV=production");
      });
      And("it shall have started nothing", () => {
        // It exits before reading its options, starting the stub or the server, so nothing was printed but the refusal.
        expect(String(child.stdout)).toBe("");
        expect(String(child.stderr).trim().split("\n")).toHaveLength(1);
      });
    });

    RuleScenario("the stand-in GitHub without test mode", ({ When, Then }) => {
      When("the stand-in GitHub is loaded with NODE_ENV {string}", (_ctx, mode: string) => {
        const result = spawnSync(process.execPath, ["--import", "./src/apps/reader/tests/e2e/oauth-preload.mjs", "-e", ""], {
          env: { ...process.env, NODE_ENV: mode },
          encoding: "utf8",
          timeout: 20_000
        });
        loadFailure = result.status === 0 ? undefined : new Error(String(result.stderr));
      });
      Then("loading it shall fail, naming the test credentials it requires", () => {
        expect(loadFailure?.message).toContain("GitHub fixture requires NODE_ENV=test and the isolated test credentials");
      });
    });
  });
});

// The browser's origin, for readers of this file: every request above comes from it unless a step says otherwise.
void ORIGIN;
