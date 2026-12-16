/**
 * Binds tests/bdd/features/dynamic.feature.
 *
 * The reader's own quiz, notebook and whiteboard pages are drawn over the published minimal course
 * (tests/support/reader.ts opens them through their real loads). The whiteboard's editor is an iframe
 * this project cannot run, so the steps play its side: they post `editor-ready` and `scene-changed` to
 * the page as the iframe would, from the iframe's window and the page's origin, and read what the page
 * posts back. The reader's server is a `fetch` that answers the data API's whiteboard calls the way
 * routes/api/whiteboard does: it keeps the elements of what was saved and stores no files.
 */
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import * as fs from "node:fs";
import * as path from "node:path";
import { tutorsId } from "@tutors/runes";
import { buildCourseTree, v013v014 } from "@tutors/rules";
import QuizPage from "../../../src/apps/reader/src/routes/(course-reader)/quiz/[courseid]/[...loid]/+page.svelte";
import NotebookPage from "../../../src/apps/reader/src/routes/(course-reader)/notebook/[courseid]/[...loid]/+page.svelte";
import WhiteboardPage from "../../../src/apps/reader/src/routes/(course-reader)/whiteboard/[courseid]/[...loid]/+page.svelte";
import { setBrowser } from "../../support/sveltekit-app.ts";
import { setPublicEnv } from "../../support/app-env-public.ts";
import { courseOf, fixtures } from "../../support/courses.ts";
import { forgetCourses, open, publish, type Opened, type Publication } from "../../support/reader.ts";

const feature = await loadFeature("tests/bdd/features/dynamic.feature");

const DOCUMENT = "https://dynamic-course.netlify.app/tutors.json";
const MINIMAL = path.join(fixtures, "minimal-course");
const BOARD = JSON.parse(fs.readFileSync(path.join(MINIMAL, "topic-03", "whiteboard-1", "board.excalidraw"), "utf8"));

describeFeature(feature, ({ Rule, AfterEachScenario }) => {
  let publication: Publication;
  let opened: Opened;

  AfterEachScenario(() => {
    cleanup();
    forgetCourses();
    setBrowser(false);
    setPublicEnv({});
    tutorsId.value = null as never;
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const openLo = async (folder: string, fixture = "minimal-course") => {
    forgetCourses();
    publication = await publish(fixture, DOCUMENT);
    const [kind] = folder.split("/").at(-1)!.split("-");
    opened = await open(`/${kind}/dynamic-course/${folder}`, publication);
  };

  /** The question on screen: the fieldset the student is answering. */
  const question = () => document.querySelector("fieldset") as HTMLFieldSetElement;
  const answer = async (text: string) => {
    const option = within(question()).getAllByRole("radio").find((radio) => radio.closest("label")!.textContent!.includes(text));
    if (!option) throw new Error(`no option "${text}"`);
    await fireEvent.click(option);
  };
  const button = (name: string | RegExp) => screen.getByRole("button", { name });

  Rule(
    "The reader shall show every question of a quiz's quiz block, with a fenced code block in a question shown as part of that question, as tutors validate reads it.",
    ({ RuleScenario }) => {
      RuleScenario("the minimal course's quiz", ({ Given, Then, And }) => {
        Given("the reader has opened {string}", async (_ctx, folder: string) => {
          await openLo(folder);
          render(QuizPage as never, { props: { data: { lo: opened.lo } } as never });
        });
        Then("the quiz shall be titled {string}", (_ctx, title: string) => {
          expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(title);
        });
        And("the quiz shall have {int} questions, answered one at a time", (_ctx, count: number) => {
          expect(document.querySelectorAll("fieldset")).toHaveLength(1);
          expect(document.body.textContent).toContain(`1 of ${count}`);
        });
        And("question {int} shall show the {string} code {string} as part of its text", async (_ctx, n: number, language: string, code: string) => {
          for (let i = 1; i < n; i++) await fireEvent.click(button(/next/i));
          const stem = question().querySelector(".quiz-legend")!;
          expect(stem.textContent).toContain("What does this print?");
          const block = stem.querySelector("pre")!;
          expect(block.textContent).toContain(code);
          expect(stem.innerHTML).toMatch(new RegExp(`language-${language}|data-language="${language}"|shiki`));
          // The stem names the group, as a legend would.
          expect(question().getAttribute("aria-labelledby")).toBe(stem.id);
        });
        And("tutors validate shall find nothing wrong with the quiz", () => {
          const tree = buildCourseTree(MINIMAL);
          expect(v013v014(tree, (relative) => fs.readFileSync(path.join(MINIMAL, relative), "utf8"))).toEqual([]);
        });
      });
    }
  );

  Rule("When a student has answered every question and submits, the reader shall mark the quiz, say the score, and show the right answer beside each of theirs.", ({ RuleScenario }) => {
    RuleScenario("two right and one wrong", ({ Given, Then, When, And }) => {
      Given("the reader has opened {string}", async (_ctx, folder: string) => {
        await openLo(folder);
        render(QuizPage as never, { props: { data: { lo: opened.lo } } as never });
      });
      Then("Submit shall not be offered until every question is answered", () => {
        expect(screen.queryByRole("button", { name: /submit/i })?.hasAttribute("disabled") ?? true).toBe(true);
      });
      When("the student answers {string}, then {string}, then {string}", async (_ctx, first: string, second: string, third: string) => {
        await answer(first);
        await fireEvent.click(button(/next/i));
        await answer(second);
        await fireEvent.click(button(/next/i));
        await answer(third);
      });
      And("submits the quiz", async () => {
        const submit = button(/submit/i);
        expect(submit).not.toBeDisabled();
        await fireEvent.click(submit);
        await tick();
      });
      Then("the reader shall say {string}", (_ctx, said: string) => {
        expect(screen.getByRole("status")).toHaveTextContent(said);
      });
      And("question {int} shall mark {string} as correct and {string} as their answer", (_ctx, n: number, right: string, theirs: string) => {
        const fieldset = document.querySelectorAll("fieldset")[n - 1]!;
        const labels = [...fieldset.querySelectorAll("label")];
        expect(labels.find((label) => label.textContent!.includes(right))!.querySelector("strong")).toHaveTextContent("Correct");
        expect(labels.find((label) => label.textContent!.includes(theirs))!.querySelector("strong")).toHaveTextContent("Your answer");
        expect(within(fieldset as HTMLElement).getAllByRole("radio").every((radio) => (radio as HTMLInputElement).disabled)).toBe(true);
      });
      When("the student retakes the quiz", async () => {
        await fireEvent.click(button(/retake/i));
        await tick();
      });
      Then("no answer shall be chosen", () => {
        expect(within(question()).getAllByRole("radio").some((radio) => (radio as HTMLInputElement).checked)).toBe(false);
        expect(document.body.textContent).toContain("1 of 3");
      });
    });

    RuleScenario("every option is a radio button named by its question", ({ Given, Then }) => {
      Given("the reader has opened {string}", async (_ctx, folder: string) => {
        await openLo(folder);
        render(QuizPage as never, { props: { data: { lo: opened.lo } } as never });
      });
      Then("every option of the question shown shall be a radio button in one group named by the question", () => {
        const group = screen.getByRole("group", { name: /Which keyword declares a variable/ });
        const radios = within(group).getAllByRole("radio") as HTMLInputElement[];
        expect(radios.map((radio) => radio.closest("label")!.textContent!.trim())).toEqual(["var", "let", "const"]);
        expect(new Set(radios.map((radio) => radio.name)).size).toBe(1);
        expect(radios.every((radio) => radio.tabIndex >= 0 || radio.getAttribute("tabindex") === null)).toBe(true);
      });
    });
  });

  Rule(
    "The reader shall show a notebook's cells in order: prose rendered, code highlighted with the output saved when it was last run, an exercise as its code, and a solution only when asked, and shall run none of it.",
    ({ RuleScenario }) => {
      RuleScenario("the minimal course's notebook", ({ Given, Then, And }) => {
        Given("the reader has opened {string}", async (_ctx, folder: string) => {
          await openLo(folder);
          render(NotebookPage as never, { props: { data: { notebook: opened.notebook } } as never });
          await tick();
        });
        Then("the notebook shall show {int} cells: markdown, code, markdown, exercise, solution, raw", (_ctx, count: number) => {
          expect(opened.notebook!.cells.map((cell) => cell.cellType)).toEqual(["markdown", "code", "markdown", "code", "code", "raw"]);
          const cells = [...document.querySelectorAll('[id^="notebook-cell-"]')];
          expect(cells).toHaveLength(count);
          expect(cells[0]!.querySelector("h1")).toHaveTextContent("Basics");
          expect(cells[1]!.textContent).toContain("print('hello')");
          expect(cells[3]!.textContent).toContain("Exercise");
          expect(cells[3]!.textContent).toContain("name = '...'");
          expect(cells[5]!.textContent).toContain("A raw cell is shown as it was written.");
        });
        And("the first code cell shall show its saved output {string} when asked", async (_ctx, output: string) => {
          const cell = document.getElementById("notebook-cell-1")!;
          expect(cell.querySelector(".notebook-outputs")).toBeNull();
          await fireEvent.click(within(cell).getByRole("button", { name: /show saved output/i }));
          expect(cell.querySelector(".notebook-outputs")).toHaveTextContent(output);
        });
        And("the solution shall be hidden until the student asks for it", async () => {
          const cell = document.getElementById("notebook-cell-4")!;
          expect(cell.textContent).not.toContain("name = 'Ada'");
          await fireEvent.click(within(cell).getByRole("button", { name: /show solution/i }));
          expect(cell.textContent).toContain("name = 'Ada'");
        });
        And("the notebook's outline shall list {string} and {string}", (_ctx, first: string, second: string) => {
          expect(opened.notebook!.outline.map((entry) => entry.title)).toEqual([first, second]);
        });
        And("nothing on the page shall offer to run code", () => {
          expect(screen.queryByRole("button", { name: /^run\b/i })).toBeNull();
          expect(document.querySelector("script, textarea, [contenteditable]")).toBeNull();
        });
      });
    }
  );

  Rule("If a quiz or a notebook carries HTML, then the reader shall draw it sanitised, with no script, no event handler and no frame from a site the reader does not embed.", ({ RuleScenario }) => {
    const HOSTILE = `<script>window.pwned = 1</script><img src="x" onerror="window.pwned = 1"><iframe src="https://evil.example"></iframe>`;
    let folder = "";
    RuleScenario("a hostile quiz and a hostile notebook", ({ Given, When, Then, And }) => {
      Given("a course whose quiz and notebook carry a script, an event handler and an iframe", () => {
        const notebook = {
          cells: [
            { cell_type: "markdown", metadata: {}, source: [`# Safe heading\n\n${HOSTILE}`] },
            { cell_type: "code", execution_count: 1, metadata: {}, source: ["print(1)"], outputs: [{ output_type: "display_data", data: { "text/html": [HOSTILE + "<b>output kept</b>"] }, metadata: {} }] }
          ],
          metadata: { kernelspec: { name: "python3", language: "python", display_name: "Python 3" } },
          nbformat: 4,
          nbformat_minor: 5
        };
        folder = courseOf({
          "course.md": "# Hostile\n\nA course.\n",
          "topic-01/topic.md": "# Topic\n\nA topic.\n",
          "topic-01/quiz-1/quiz.md": `# Quiz\n\nProse kept. ${HOSTILE}\n\n\`\`\`quiz\nquestion: Safe question ${HOSTILE}\noptions:\n  - one ${HOSTILE}\n  - two\ncorrect: 0\n\`\`\`\n`,
          "topic-01/notebook-1/notebook.md": "# Notebook\n",
          "topic-01/notebook-1/n.ipynb": JSON.stringify(notebook)
        }, "dynamic-course");
      });
      When("the reader opens the quiz and the notebook", async () => {
        forgetCourses();
        publication = await publish(folder, DOCUMENT);
        const quiz = await open("/quiz/dynamic-course/topic-01/quiz-1", publication);
        render(QuizPage as never, { props: { data: { lo: quiz.lo } } as never });
        const notebook = await open("/notebook/dynamic-course/topic-01/notebook-1", publication);
        render(NotebookPage as never, { props: { data: { notebook: notebook.notebook } } as never });
        await tick();
        const cell = document.getElementById("notebook-cell-1")!;
        await fireEvent.click(within(cell).getByRole("button", { name: /show saved output/i }));
      });
      Then("neither page shall contain a script, an inline event handler or a frame that loads anything", () => {
        expect(document.querySelectorAll("script")).toHaveLength(0);
        // The sanitiser keeps a frame only for the video hosts a course embeds, and takes any other's address away.
        expect([...document.querySelectorAll("iframe")].map((frame) => frame.getAttribute("src"))).toEqual([null, null, null, null, null]);
        expect([...document.querySelectorAll("*")].flatMap((el) => [...el.attributes].map((a) => a.name)).filter((name) => name.startsWith("on"))).toEqual([]);
        expect((window as { pwned?: number }).pwned).toBeUndefined();
      });
      And("the text around them shall still be shown", () => {
        expect(document.body.textContent).toContain("Prose kept.");
        expect(document.body.textContent).toContain("Safe question");
        expect(document.body.textContent).toContain("Safe heading");
        expect(document.body.textContent).toContain("output kept");
      });
    });
  });

  // ---- The whiteboard ------------------------------------------------------------------------

  /** The reader's server, as far as the whiteboard uses it. */
  const server = { saves: [] as { courseId: string; route: string; shared: boolean; elements: unknown[]; files?: unknown }[], stored: new Map<string, unknown[]>(), refuse: false };
  const posted: { type: string; [key: string]: unknown }[] = [];
  const roomOf = (body: { courseId: string; route: string; shared: boolean }) => `${body.courseId}|${body.route}|${body.shared ? "shared" : tutorsId.value?.login}`;

  const whiteboardFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost/");
    if (url.pathname.endsWith("board.excalidraw")) return new Response(JSON.stringify(BOARD), { status: 200 });
    if (url.pathname === "/api/whiteboard" && init?.method === "PUT") {
      if (server.refuse) return new Response(null, { status: 500 });
      const body = JSON.parse(String(init.body));
      server.saves.push(body);
      server.stored.set(roomOf(body), body.elements);
      return new Response(null, { status: 204 });
    }
    if (url.pathname === "/api/whiteboard") {
      const room = { courseId: url.searchParams.get("courseId")!, route: url.searchParams.get("route")!, shared: url.searchParams.get("shared") === "true" };
      const elements = server.stored.get(roomOf(room));
      return new Response(JSON.stringify({ scene: elements ? { elements, files: {} } : null }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("", { status: 404 });
  };

  const iframe = () => document.querySelector(".whiteboard-canvas iframe") as HTMLIFrameElement;
  /**
   * happy-dom loads no frame, so an iframe has no window. Each one the page draws is given a stand-in
   * that records what the page posts to it; the page tells its own iframe's messages by this window.
   */
  const frameWindow = () => {
    const frame = iframe();
    if (!frame.contentWindow) {
      const stand = { postMessage: (message: unknown) => void posted.push(message as never) };
      Object.defineProperty(frame, "contentWindow", { value: stand, configurable: true });
    }
    return frame.contentWindow!;
  };
  /** Posts to the page as the iframe would. */
  const fromIframe = async (data: Record<string, unknown>) => {
    const event = new MessageEvent("message", { data, origin: window.location.origin });
    Object.defineProperty(event, "source", { value: frameWindow() });
    window.dispatchEvent(event);
    await vi.advanceTimersByTimeAsync(0);
    await tick();
  };
  const settle = async () => {
    for (let i = 0; i < 5; i++) {
      await vi.advanceTimersByTimeAsync(0);
      await tick();
    }
  };

  const openWhiteboard = async (login: string | null, folder: string) => {
    server.saves = [];
    server.stored.clear();
    server.refuse = false;
    posted.length = 0;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("fetch", whiteboardFetch);
    setBrowser(true);
    setPublicEnv({ PUBLIC_ANON_MODE: "FALSE" });
    tutorsId.value = (login ? { login, name: login, email: "", image: "", share: "true", sentiment: "neutral" } : null) as never;
    await openLo(folder);
    render(WhiteboardPage as never, { props: { data: { lo: opened.lo } } as never });
    await settle();
  };

  const switchToEdit = async () => {
    await fireEvent.click(screen.getByRole("button", { name: /edit/i }));
    await settle();
    await fromIframe({ type: "editor-ready" });
    await settle();
  };

  const RECTANGLE = { id: "rect-1", type: "rectangle", x: 10, y: 10, width: 100, height: 50 };
  const draw = (elements: unknown[]) => fromIframe({ type: "scene-changed", elements });
  const initialScene = () => (posted.filter((message) => message.type === "init-editor").at(-1)?.initialScene ?? null) as { elements: unknown[] } | null;
  const says = (_ctx: unknown, text: string) => void expect(document.querySelector(".whiteboard-status")).toHaveTextContent(text);
  const twoSeconds = async () => {
    await vi.advanceTimersByTimeAsync(2000);
    await settle();
  };

  Rule(
    "When a signed-in student edits a whiteboard, the reader shall save the drawing two seconds after the last change and say so, and shall open it again as saved.",
    ({ RuleScenario }) => {
      RuleScenario("save and reload a personal whiteboard", ({ Given, When, Then, And }) => {
        Given("{string} has opened {string}", (_ctx, login: string, folder: string) => openWhiteboard(login, folder));
        When("they switch to Edit", switchToEdit);
        Then("the editor shall be given the whiteboard's own drawing", () => {
          expect(initialScene()!.elements).toEqual(BOARD.elements);
          expect(posted.at(-1)).toMatchObject({ type: "init-editor", user: { id: "student" } });
          // A personal copy collaborates with nobody, so it is given no Realtime connection.
          expect(posted.at(-1)!.supabaseAnonKey).toBeUndefined();
        });
        When("they draw a rectangle", () => draw([RECTANGLE]));
        And("two seconds pass", twoSeconds);
        Then("the reader shall have saved the rectangle to their personal copy of the whiteboard", () => {
          expect(server.saves).toEqual([{ courseId: "dynamic-course", route: opened.lo.route, shared: false, elements: [RECTANGLE] }]);
        });
        And("the reader shall say {string}", says);
        When("they open the whiteboard again and switch to Edit", async () => {
          cleanup();
          render(WhiteboardPage as never, { props: { data: { lo: opened.lo } } as never });
          await settle();
          posted.length = 0;
          await switchToEdit();
        });
        Then("the editor shall be given the rectangle", () => {
          expect(initialScene()!.elements).toEqual([RECTANGLE]);
        });
      });

      RuleScenario("an image is not saved", ({ Given, When, And, Then }) => {
        Given("{string} has opened {string}", (_ctx, login: string, folder: string) => openWhiteboard(login, folder));
        When("they switch to Edit", switchToEdit);
        And("they place an image on the board", () =>
          // What Excalidraw's editor posts (static/excalidraw-editor.html): the elements, not the files.
          draw([{ id: "img-1", type: "image", fileId: "file-1", x: 0, y: 0, width: 64, height: 64 }])
        );
        And("two seconds pass", twoSeconds);
        Then("what the reader saved shall hold the image's element but not its file", () => {
          expect(server.saves).toHaveLength(1);
          expect(server.saves[0]!.elements).toEqual([expect.objectContaining({ type: "image", fileId: "file-1" })]);
          expect(server.saves[0]!.files).toBeUndefined();
          const editor = fs.readFileSync(path.join(fixtures, "..", "..", "src", "apps", "reader", "static", "excalidraw-editor.html"), "utf8");
          expect(editor).toMatch(/type:\s*["']scene-changed["'],\s*elements/);
        });
      });
    }
  );

  Rule("If the server does not save a whiteboard, then the reader shall say the changes were not saved and keep the drawing open.", ({ RuleScenario }) => {
    RuleScenario("the server refuses the save", ({ Given, And, When, Then }) => {
      Given("{string} has opened {string}", (_ctx, login: string, folder: string) => openWhiteboard(login, folder));
      And("a server that refuses whiteboard saves", () => void (server.refuse = true));
      When("they switch to Edit", switchToEdit);
      And("they draw a rectangle", () => draw([RECTANGLE]));
      And("two seconds pass", twoSeconds);
      Then("the reader shall say {string}", says);
      And("the editor shall still be open", () => {
        expect(iframe()).toHaveAttribute("src", "/excalidraw-editor.html");
        expect(screen.getByRole("button", { name: /edit/i })).toHaveAttribute("aria-pressed", "true");
      });
    });
  });

  Rule("While nobody is signed in, the reader shall let a whiteboard be drawn on but save nothing, and say so.", ({ RuleScenario }) => {
    RuleScenario("an anonymous student edits", ({ Given, When, And, Then }) => {
      Given("nobody is signed in and the reader has opened {string}", (_ctx, folder: string) => openWhiteboard(null, folder));
      When("they switch to Edit", switchToEdit);
      And("they draw a rectangle", () => draw([RECTANGLE]));
      And("two seconds pass", twoSeconds);
      Then("the reader shall have saved nothing", () => expect(server.saves).toEqual([]));
      And("the reader shall say {string}", says);
    });
  });
});
