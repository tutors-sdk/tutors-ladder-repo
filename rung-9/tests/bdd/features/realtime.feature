Feature: Realtime, through one gateway

  Rung 8 is the first rung where a page hears about other people as it happens. Tutors does not
  talk to a Realtime broker directly. It names topics, publishes and subscribes through a gateway
  (`@tutors/realtime`, the port), and an adapter translates for one broker: Supabase Realtime
  (`@tutors/realtime-supabase`), or, with nothing configured, the offline adapter, which sends
  nothing and joins nothing. The budget, the backoff and the counting live in the gateway, so every
  adapter gets them.

  These Rules drive the real gateway over an in-memory adapter (tests/support/memory-realtime.ts).
  It is a test double, not a broker: the ladder has none of its own, and two browsers see each other
  only through a Supabase project (docs/the-ports.md). Lifted from the mono-repo's
  realtime-gateway.feature (its Rules 0311 to 0315), which drives the gateway over a recording
  Supabase client instead.

  Background:
    Given a fresh realtime gateway over the in-memory adapter

  @rule-0044 @ears-unwanted
  Rule: If broadcasts are requested faster than the Realtime budget of 10 a second, then tutors shall drop the excess and count it as dropped.

    Scenario: A burst of publishes sends only the budget
      When 25 activity events are published within one second
      Then 10 broadcasts have been sent
      And 15 broadcasts are counted as dropped

    Scenario: The budget refills after a second
      Given 10 activity events have been published within one second
      When 1 second passes
      And 1 activity event is published
      Then 11 broadcasts have been sent

    Scenario: Sends on a joined channel share the budget
      Given the gateway has joined "web-dev-101"
      When 12 messages are sent on that channel within one second
      Then 10 broadcasts have been sent
      And 2 broadcasts are counted as dropped

  @rule-0045 @ears-event-driven
  Rule: When a Realtime channel reports an error or a timeout, tutors shall leave it and rejoin after a jittered exponential backoff of at most 30 seconds.

    Scenario: The first failure rejoins after a jittered share of 1 second
      Given the gateway has joined "web-dev-101"
      And the jitter draw is 0.5
      When the channel reports an error
      Then the failed channel has been left
      And "web-dev-101" is rejoined after 500 milliseconds

    Scenario: Repeated failures double the delay up to 30 seconds
      Given the gateway has joined "web-dev-101"
      And the jitter draw is 1
      When the channel times out 7 times in a row
      Then the rejoin delays were "1000, 2000, 4000, 8000, 16000, 30000, 30000" milliseconds

    Scenario: The jitter spreads the tabs that fail together
      Given the gateway has joined "web-dev-101"
      And the jitter draw is 0.25
      When the channel times out 3 times in a row
      Then the rejoin delays were "250, 500, 1000" milliseconds

    Scenario: A successful rejoin resets the backoff
      Given the gateway has joined "web-dev-101"
      And the jitter draw is 1
      When the channel times out 3 times in a row
      And the channel rejoins successfully
      And the channel times out 1 times in a row
      Then the last rejoin delay was 1000 milliseconds

  @rule-0046 @ears-state-driven
  Rule: While a Realtime channel is waiting to rejoin, tutors shall report its subscription as degraded and send nothing on it.

    @active

    Scenario: A failed channel is degraded
      Given the gateway has joined "web-dev-101"
      When the channel reports an error
      Then the subscription is "degraded"
      And a send on it is not delivered

    @inactive

    Scenario: A rejoined channel is live again
      Given the gateway has joined "web-dev-101"
      And the jitter draw is 0.5
      When the channel reports an error
      And 500 milliseconds pass
      Then the subscription is "live"
      And a send on it is delivered

  @rule-0047 @ears-unwanted
  Rule: If a tab requests more than 3 Realtime channels, then tutors shall refuse the extra channel and count it as refused.

    Scenario: A fourth channel is refused
      Given the gateway has joined "course-a", "course-b" and "course-c"
      When "course-d" is requested
      Then "course-d" is not joined
      And the "course-d" subscription is "closed"
      And 1 channel is counted as refused on "course-d"

    Scenario: Requesting a joined topic again shares its channel
      Given the gateway has joined "course-a", "course-b" and "course-c"
      When "course-a" is requested again
      Then 3 channels are joined
      And both "course-a" subscriptions receive a message sent to it

    Scenario: Closing a channel frees its place
      Given the gateway has joined "course-a", "course-b" and "course-c"
      When "course-c" is closed and "course-d" is requested
      Then "course-d" is joined

  @rule-0048 @ears-ubiquitous
  Rule: Tutors shall hand a topic's messages to its subscribers in the order the broker delivers them, and count what it sends and receives on each topic.

    Scenario: Messages arrive in order
      Given the gateway has joined "web-dev-101"
      When messages 1 to 6 arrive on "web-dev-101"
      Then the subscriber has heard messages 1 to 6 in that order

    Scenario: Sent and received broadcasts are counted per topic
      Given the gateway has joined "web-dev-101"
      When 2 messages are sent on that channel within one second
      And 3 messages arrive on "web-dev-101"
      And 1 activity event is published
      Then "web-dev-101" counts 2 sent and 3 received
      And "tutors-all-course-access" counts 1 sent and 0 received

  @rule-0049 @ears-event-driven
  Rule: When a tab closes its last subscription to a topic, or leaves Realtime altogether, tutors shall leave the broker's channel and leave no timer or listener behind.

    Scenario: Closing the last subscription leaves the channel
      Given the gateway has joined "web-dev-101"
      When the subscription is closed
      Then "web-dev-101" is not joined
      And a message that arrives on "web-dev-101" is heard by nobody

    Scenario: Closing one of two subscriptions keeps the channel for the other
      Given the gateway has joined "web-dev-101"
      And "web-dev-101" is requested again
      When the first subscription is closed
      Then "web-dev-101" is joined
      And a message that arrives on "web-dev-101" is heard by the second subscription only

    Scenario: A closed subscription is not rejoined
      Given the gateway has joined "web-dev-101"
      And the jitter draw is 1
      When the channel reports an error
      And the subscription is closed
      And 30 seconds pass
      Then "web-dev-101" is not joined
      And no timer is left waiting

    Scenario: Leaving Realtime altogether, mid-backoff
      Given the gateway has joined "course-a", "course-b" and "course-c"
      And "course-b" has failed and is waiting to rejoin
      When the tab leaves Realtime altogether
      Then no channel is joined
      And no timer is left waiting
      And the counts are empty

  @rule-0050 @ears-optional
  Rule: Where no Realtime broker is configured, tutors shall run the same gateway over the offline adapter, which sends nothing and joins nothing.

    Rationale: anonymous mode (`pnpm dev`, and every deployment without a Supabase project) runs the
    reader and Tutors Live with nothing to connect to. Presence and Live then do nothing rather than
    fail, and nothing a page asks of Realtime throws.

    Scenario: an anonymous reader's gateway
      Given the reader's own gateway, in anonymous mode
      When a page subscribes to "web-dev-101" and publishes an activity event
      Then the subscription never goes live
      And nothing is sent anywhere
