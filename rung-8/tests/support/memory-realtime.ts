/**
 * An in-memory Realtime adapter, for the tests: a `RealtimeAdapter` (src/services/community/realtime)
 * whose broker is a list in this process. The real gateway runs over it unchanged, so a test drives
 * the budget, the backoff, the refusals and the teardown the browser runs, and only the broker is
 * pretend.
 *
 * It is a test double and nothing more. There is no local broker on the ladder: two browsers see each
 * other over Realtime only through a Supabase project (docs/the-ports.md). What this one does:
 *
 *   publish(topic, …)    delivers to every channel joined to the topic, in the order it is called
 *   join(topic, …)       a channel, confirmed with SUBSCRIBED on the next microtask (unless told not to)
 *   channel.send(…)      delivers to the topic's other channels, and to the sender when it joined with `self`
 *   channel.leave()      stops delivery to it
 *
 * A test can make a channel report a status (`report`), stop confirming joins, or deliver a message as
 * if another client had sent it (`deliver`).
 */
import type { ChannelStatus, JoinOptions, RealtimeAdapter, Topic } from "@tutors/realtime";

export interface MemoryChannel {
  topic: string;
  options: JoinOptions;
  /** True from the join until the gateway leaves it. */
  joined: boolean;
  /** What the gateway sent on this channel, in order. */
  sent: { event: string; payload: unknown }[];
  /** Makes the broker report a status on this channel, as Supabase does on an error or a timeout. */
  report(status: ChannelStatus): void;
  receive(event: string, payload: unknown): void;
}

export interface MemoryBroker {
  adapter: RealtimeAdapter;
  /** Every channel ever joined, oldest first. */
  channels: MemoryChannel[];
  /** What was published without joining, in order. */
  published: { topic: string; event: string; payload: unknown }[];
  /** Whether a join is confirmed with SUBSCRIBED; a test turns this off to keep a channel failing. */
  confirmJoins: boolean;
  /** The channels joined to `topic` now. */
  joined(topic: string): MemoryChannel[];
  /** Deliver a message to every channel joined to `topic`, as if another client had sent it. */
  deliver(topic: string, event: string, payload: unknown): void;
  reset(): void;
}

export function memoryBroker(): MemoryBroker {
  const broker: MemoryBroker = {
    channels: [],
    published: [],
    confirmJoins: true,
    joined: (topic) => broker.channels.filter((channel) => channel.topic === topic && channel.joined),
    deliver(topic, event, payload) {
      for (const channel of broker.joined(topic)) channel.receive(event, payload);
    },
    reset() {
      broker.channels = [];
      broker.published = [];
      broker.confirmJoins = true;
    },
    adapter: {
      async publish(topic: Topic, event: string, payload: unknown) {
        broker.published.push({ topic, event, payload });
        broker.deliver(topic, event, payload);
      },
      join(topic, options, onMessage, onStatus) {
        const channel: MemoryChannel = {
          topic,
          options,
          joined: true,
          sent: [],
          report: (status) => onStatus(status),
          receive: (event, payload) => {
            if (channel.joined) onMessage(event, payload);
          }
        };
        broker.channels.push(channel);
        if (broker.confirmJoins) queueMicrotask(() => channel.joined && onStatus("SUBSCRIBED"));
        return {
          async send(event, payload) {
            channel.sent.push({ event, payload });
            for (const other of broker.joined(topic)) if (other !== channel || options.self) other.receive(event, payload);
          },
          async leave() {
            channel.joined = false;
          }
        };
      }
    }
  };
  return broker;
}
