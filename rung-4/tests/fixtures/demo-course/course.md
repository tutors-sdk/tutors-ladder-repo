# Layout Demo Course

Where things are allowed to sit.

A Tutors course is a tree of *composites* — `course`, `topic`, `unit` and `side` — and they
nest more freely than most authors realise. This course is mostly empty of content on purpose;
its subject is the shape.

| At the course root | |
| --- | --- |
| `unit-1/` | a unit directly under the course, with no topic above it |
| `unit-2/` | a unit holding a topic, which holds a unit, which holds another topic |
| `side-unit/` | a sidebar at the course root, holding topics of its own |

Everything here renders from files alone. `quiz`, `notebook` and `whiteboard` are missing
because each needs something rung 1 has not got.
