/**
 * Binds tests/bdd/features/realtime.feature.
 *
 * The gateway is the real one (`@tutors/realtime`); the broker is the in-memory adapter in
 * tests/support/memory-realtime.ts. Time is vitest's fake clock, so a backoff of 30 seconds takes none,
 * and the delay the gateway chose is read from the timer it set. Lifted from the mono-repo's
 * realtime-gateway.steps.ts, which reads the same things off a recording Supabase client.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { createRealtimeGateway, topics, type RealtimeGateway, type Subscription, type Topic } from "@tutors/realtime";
import { memoryBroker, type MemoryChannel } from "../../support/memory-realtime.ts";

const feature = await loadFeature("tests/bdd/features/realtime.feature");
const broker = memoryBroker();

describeFeature(feature, ({ Background, Rule, AfterEachScenario }) => {
  let gateway: RealtimeGateway;
  let subscription: Subscription;
  let joined: MemoryChannel;
  const subscriptions = new Map<string, Subscription[]>();
  const heard = new Map<string, unknown[][]>();
  let delays: number[] = [];

  const topic = (name: string) => topics.courseActivity(name);
  const join = (name: string) => {
    const list = subscriptions.get(name) ?? [];
    const index = list.length;
    const handle = gateway.subscribe(topic(name), {
      onMessage: (event, payload) => {
        const key = `${name}#${index}`;
        heard.set(key, [...(heard.get(key) ?? []), [event, payload]]);
      }
    });
    subscriptions.set(name, [...list, handle]);
    return handle;
  };
  /** Lets the broker's confirmations and a rejoin that waits on a leave go ahead. */
  const flush = async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
  };
  const sentCount = () => broker.channels.flatMap((channel) => channel.sent).length + broker.published.length;
  const totals = (kind: "sent" | "dropped" | "refused") => Object.values(gateway.counts()).reduce((sum, counts) => sum + counts[kind], 0);
  const publish = (count: number) => {
    for (let i = 0; i < count; i++) gateway.publish(topics.platformActivity(), "lo-event", { i });
  };
  const jitter = (_ctx: unknown, draw: number) => void vi.spyOn(Math, "random").mockReturnValue(draw);
  const joinOne = async (_ctx: unknown, name: string) => {
    subscription = join(name);
    await flush();
    joined = broker.joined(name)[0];
    expect(subscription.state()).toBe("live");
  };
  const fail = (status: "CHANNEL_ERROR" | "TIMED_OUT") => {
    const before = vi.getTimerCount();
    const spy = vi.spyOn(globalThis, "setTimeout");
    broker.joined(joined.topic)[0]?.report(status);
    const call = spy.mock.calls.at(-1);
    if (vi.getTimerCount() > before && call) delays.push(call[1] as number);
    spy.mockRestore();
  };
  /** Each rejoin is accepted but never confirmed, so every failure is a repeat. */
  const failTimes = async (_ctx: unknown, times: number) => {
    broker.confirmJoins = false;
    for (let i = 0; i < times; i++) {
      fail("TIMED_OUT");
      vi.advanceTimersByTime(delays.at(-1)!);
      await flush();
    }
  };
  const joinThree = async () => {
    for (const name of ["course-a", "course-b", "course-c"]) join(name);
    await flush();
  };
  const delayList = (list: string) => list.split(",").map((n) => Number(n.trim()));
  const pass = async (ms: number) => {
    vi.advanceTimersByTime(ms);
    await flush();
  };

  AfterEachScenario(async () => {
    await gateway.reset();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  Background(({ Given }) => {
    Given("a fresh realtime gateway over the in-memory adapter", () => {
      broker.reset();
      subscriptions.clear();
      heard.clear();
      delays = [];
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: new Date("2026-12-16T10:00:00Z") });
      gateway = createRealtimeGateway({ adapter: broker.adapter });
    });
  });

  Rule("If broadcasts are requested faster than the Realtime budget of 10 a second, then tutors shall drop the excess and count it as dropped.", ({ RuleScenario }) => {
    const sent = (_ctx: unknown, count: number) => expect(sentCount()).toBe(count);
    const dropped = (_ctx: unknown, count: number) => expect(totals("dropped")).toBe(count);
    RuleScenario("A burst of publishes sends only the budget", ({ When, Then, And }) => {
      When("{number} activity events are published within one second", async (_ctx, count: number) => {
        publish(count);
        await flush();
      });
      Then("{number} broadcasts have been sent", sent);
      And("{number} broadcasts are counted as dropped", dropped);
    });
    RuleScenario("The budget refills after a second", ({ Given, When, And, Then }) => {
      Given("{number} activity events have been published within one second", (_ctx, count: number) => publish(count));
      When("{number} second passes", (_ctx, seconds: number) => pass(seconds * 1000));
      And("{number} activity event is published", async (_ctx, count: number) => {
        publish(count);
        await flush();
      });
      Then("{number} broadcasts have been sent", sent);
    });
    RuleScenario("Sends on a joined channel share the budget", ({ Given, When, Then, And }) => {
      Given("the gateway has joined {string}", joinOne);
      When("{number} messages are sent on that channel within one second", async (_ctx, count: number) => {
        for (let i = 0; i < count; i++) subscription.send("lo-event", { i });
        await flush();
      });
      Then("{number} broadcasts have been sent", sent);
      And("{number} broadcasts are counted as dropped", dropped);
    });
  });

  Rule(
    "When a Realtime channel reports an error or a timeout, tutors shall leave it and rejoin after a jittered exponential backoff of at most 30 seconds.",
    ({ RuleScenario }) => {
      RuleScenario("The first failure rejoins after a jittered share of 1 second", ({ Given, And, When, Then }) => {
        Given("the gateway has joined {string}", joinOne);
        And("the jitter draw is {number}", jitter);
        When("the channel reports an error", () => fail("CHANNEL_ERROR"));
        Then("the failed channel has been left", async () => {
          await flush();
          expect(joined.joined).toBe(false);
        });
        And("{string} is rejoined after {number} milliseconds", async (_ctx, name: string, ms: number) => {
          await pass(ms - 1);
          expect(broker.joined(name)).toHaveLength(0);
          await pass(1);
          expect(broker.joined(name)).toHaveLength(1);
          expect(broker.joined(name)[0]).not.toBe(joined);
        });
      });
      RuleScenario("Repeated failures double the delay up to 30 seconds", ({ Given, And, When, Then }) => {
        Given("the gateway has joined {string}", joinOne);
        And("the jitter draw is {number}", jitter);
        When("the channel times out {number} times in a row", failTimes);
        Then("the rejoin delays were {string} milliseconds", (_ctx, list: string) => expect(delays).toEqual(delayList(list)));
      });
      RuleScenario("The jitter spreads the tabs that fail together", ({ Given, And, When, Then }) => {
        Given("the gateway has joined {string}", joinOne);
        And("the jitter draw is {number}", jitter);
        When("the channel times out {number} times in a row", failTimes);
        Then("the rejoin delays were {string} milliseconds", (_ctx, list: string) => expect(delays).toEqual(delayList(list)));
      });
      RuleScenario("A successful rejoin resets the backoff", ({ Given, And, When, Then }) => {
        Given("the gateway has joined {string}", joinOne);
        And("the jitter draw is {number}", jitter);
        When("the channel times out {number} times in a row", failTimes);
        And("the channel rejoins successfully", () => {
          broker.confirmJoins = true;
          broker.joined(joined.topic)[0].report("SUBSCRIBED");
          expect(subscription.state()).toBe("live");
        });
        And("the channel times out {number} times in a row", (_ctx, times: number) => {
          for (let i = 0; i < times; i++) fail("TIMED_OUT");
        });
        Then("the last rejoin delay was {number} milliseconds", (_ctx, ms: number) => expect(delays.at(-1)).toBe(ms));
      });
    }
  );

  Rule("While a Realtime channel is waiting to rejoin, tutors shall report its subscription as degraded and send nothing on it.", ({ RuleScenario }) => {
    const state = (_ctx: unknown, expected: string) => expect(subscription.state()).toBe(expected);
    RuleScenario("A failed channel is degraded", ({ Given, When, Then, And }) => {
      Given("the gateway has joined {string}", joinOne);
      When("the channel reports an error", () => fail("CHANNEL_ERROR"));
      Then("the subscription is {string}", state);
      And("a send on it is not delivered", async () => {
        expect(subscription.send("lo-event", {})).toBe(false);
        await flush();
        expect(sentCount()).toBe(0);
      });
    });
    RuleScenario("A rejoined channel is live again", ({ Given, And, When, Then }) => {
      Given("the gateway has joined {string}", joinOne);
      And("the jitter draw is {number}", jitter);
      When("the channel reports an error", () => fail("CHANNEL_ERROR"));
      And("{number} milliseconds pass", (_ctx, ms: number) => pass(ms));
      Then("the subscription is {string}", state);
      And("a send on it is delivered", async () => {
        expect(subscription.send("lo-event", {})).toBe(true);
        await flush();
        expect(sentCount()).toBe(1);
      });
    });
  });

  Rule("If a tab requests more than 3 Realtime channels, then tutors shall refuse the extra channel and count it as refused.", ({ RuleScenario }) => {
    RuleScenario("A fourth channel is refused", ({ Given, When, Then, And }) => {
      Given("the gateway has joined {string}, {string} and {string}", joinThree);
      When("{string} is requested", (_ctx, name: string) => void join(name));
      Then("{string} is not joined", (_ctx, name: string) => expect(broker.joined(name)).toHaveLength(0));
      And("the {string} subscription is {string}", (_ctx, name: string, expected: string) => expect(subscriptions.get(name)![0].state()).toBe(expected));
      And("{number} channel is counted as refused on {string}", (_ctx, count: number, name: string) => expect(gateway.counts()[topic(name)].refused).toBe(count));
    });
    RuleScenario("Requesting a joined topic again shares its channel", ({ Given, When, Then, And }) => {
      Given("the gateway has joined {string}, {string} and {string}", joinThree);
      When("{string} is requested again", (_ctx, name: string) => void join(name));
      Then("{number} channels are joined", (_ctx, count: number) => expect(broker.channels.filter((channel) => channel.joined)).toHaveLength(count));
      And("both {string} subscriptions receive a message sent to it", (_ctx, name: string) => {
        broker.deliver(name, "lo-event", {});
        expect(heard.get(`${name}#0`)).toHaveLength(1);
        expect(heard.get(`${name}#1`)).toHaveLength(1);
      });
    });
    RuleScenario("Closing a channel frees its place", ({ Given, When, Then }) => {
      Given("the gateway has joined {string}, {string} and {string}", joinThree);
      When("{string} is closed and {string} is requested", async (_ctx, closed: string, requested: string) => {
        await subscriptions.get(closed)![0].close();
        join(requested);
        await flush();
      });
      Then("{string} is joined", (_ctx, name: string) => expect(broker.joined(name)).toHaveLength(1));
    });
  });

  Rule(
    "Tutors shall hand a topic's messages to its subscribers in the order the broker delivers them, and count what it sends and receives on each topic.",
    ({ RuleScenario }) => {
      RuleScenario("Messages arrive in order", ({ Given, When, Then }) => {
        Given("the gateway has joined {string}", joinOne);
        When("messages {int} to {int} arrive on {string}", (_ctx, from: number, to: number, name: string) => {
          for (let n = from; n <= to; n++) broker.deliver(name, "lo-event", { n });
        });
        Then("the subscriber has heard messages {int} to {int} in that order", (_ctx, from: number, to: number) => {
          const expected = Array.from({ length: to - from + 1 }, (_, i) => ["lo-event", { n: from + i }]);
          expect(heard.get("web-dev-101#0")).toEqual(expected);
        });
      });
      RuleScenario("Sent and received broadcasts are counted per topic", ({ Given, When, And, Then }) => {
        Given("the gateway has joined {string}", joinOne);
        When("{number} messages are sent on that channel within one second", (_ctx, count: number) => {
          for (let i = 0; i < count; i++) subscription.send("lo-event", { i });
        });
        And("{number} messages arrive on {string}", (_ctx, count: number, name: string) => {
          for (let i = 0; i < count; i++) broker.deliver(name, "lo-event", { i });
        });
        And("{number} activity event is published", (_ctx, count: number) => publish(count));
        Then("{string} counts {number} sent and {number} received", (_ctx, name: string, sent: number, got: number) => {
          expect(gateway.counts()[name as Topic]).toMatchObject({ sent, received: got });
        });
        And("{string} counts {number} sent and {number} received", (_ctx, name: string, sent: number, got: number) => {
          expect(gateway.counts()[name as Topic]).toMatchObject({ sent, received: got });
        });
      });
    }
  );

  Rule(
    "When a tab closes its last subscription to a topic, or leaves Realtime altogether, tutors shall leave the broker's channel and leave no timer or listener behind.",
    ({ RuleScenario }) => {
      const notJoined = (_ctx: unknown, name: string) => expect(broker.joined(name)).toHaveLength(0);
      const noTimer = () => expect(vi.getTimerCount()).toBe(0);
      RuleScenario("Closing the last subscription leaves the channel", ({ Given, When, Then, And }) => {
        Given("the gateway has joined {string}", joinOne);
        When("the subscription is closed", () => subscription.close());
        Then("{string} is not joined", notJoined);
        And("a message that arrives on {string} is heard by nobody", (_ctx, name: string) => {
          // Straight to the channel, as a broker that had not yet processed the leave might.
          joined.joined = true;
          joined.receive("lo-event", { late: true });
          expect(heard.get(`${name}#0`)).toBeUndefined();
        });
      });
      RuleScenario("Closing one of two subscriptions keeps the channel for the other", ({ Given, And, When, Then }) => {
        Given("the gateway has joined {string}", joinOne);
        And("{string} is requested again", (_ctx, name: string) => void join(name));
        When("the first subscription is closed", () => subscription.close());
        Then("{string} is joined", (_ctx, name: string) => expect(broker.joined(name)).toHaveLength(1));
        And("a message that arrives on {string} is heard by the second subscription only", (_ctx, name: string) => {
          broker.deliver(name, "lo-event", {});
          expect(heard.get(`${name}#0`)).toBeUndefined();
          expect(heard.get(`${name}#1`)).toHaveLength(1);
        });
      });
      RuleScenario("A closed subscription is not rejoined", ({ Given, And, When, Then }) => {
        Given("the gateway has joined {string}", joinOne);
        And("the jitter draw is {number}", jitter);
        When("the channel reports an error", () => fail("CHANNEL_ERROR"));
        And("the subscription is closed", () => subscription.close());
        And("{number} seconds pass", (_ctx, seconds: number) => pass(seconds * 1000));
        Then("{string} is not joined", notJoined);
        And("no timer is left waiting", noTimer);
      });
      RuleScenario("Leaving Realtime altogether, mid-backoff", ({ Given, And, When, Then }) => {
        Given("the gateway has joined {string}, {string} and {string}", joinThree);
        And("{string} has failed and is waiting to rejoin", (_ctx, name: string) => {
          broker.joined(name)[0].report("CHANNEL_ERROR");
          expect(subscriptions.get(name)![0].state()).toBe("degraded");
          expect(vi.getTimerCount()).toBe(1);
        });
        When("the tab leaves Realtime altogether", () => gateway.reset());
        Then("no channel is joined", () => expect(broker.channels.filter((channel) => channel.joined)).toEqual([]));
        And("no timer is left waiting", noTimer);
        And("the counts are empty", () => expect(gateway.counts()).toEqual({}));
      });
    }
  );

  Rule(
    "Where no Realtime broker is configured, tutors shall run the same gateway over the offline adapter, which sends nothing and joins nothing.",
    ({ RuleScenario }) => {
      RuleScenario("an anonymous reader's gateway", ({ Given, When, Then, And }) => {
        let readers: RealtimeGateway;
        let offline: Subscription;
        const fetches = vi.fn();
        Given("the reader's own gateway, in anonymous mode", async () => {
          vi.stubGlobal("fetch", fetches);
          vi.stubGlobal("WebSocket", vi.fn());
          // The module the reader and Live import, in a test whose public environment is anonymous.
          readers = (await import("../../../src/services/community/src/services/realtime.ts")).realtime;
        });
        When("a page subscribes to {string} and publishes an activity event", async (_ctx, name: string) => {
          offline = readers.subscribe(topic(name), { onMessage: () => {} });
          expect(readers.publish(topics.platformActivity(), "lo-event", {})).toBe(true);
          await pass(60_000);
        });
        Then("the subscription never goes live", () => {
          expect(offline.state()).toBe("joining");
          expect(offline.send("lo-event", {})).toBe(false);
        });
        And("nothing is sent anywhere", async () => {
          await offline.close();
          expect(fetches).not.toHaveBeenCalled();
          expect(WebSocket).not.toHaveBeenCalled();
          vi.unstubAllGlobals();
        });
      });
    }
  );
});
