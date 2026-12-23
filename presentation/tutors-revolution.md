---
marp: true
title: The (R)evolution of Tutors
description: From one npm package in 2016 to four repositories and a ladder in 2026
paginate: true
size: 16:9
style: |
  section {
    background: #F6F6F6;
    color: #202020;
    font-family: Inter, 'Segoe UI', system-ui, sans-serif;
    font-size: 28px;
    line-height: 1.4;
    padding: 50px 64px 54px;
    place-content: start normal;
  }
  section::after { color: #636363; font-size: 15px; }
  h1 { color: #202020; font-size: 47px; line-height: 1.15; letter-spacing: -0.02em; margin: 0 0 22px; }
  h3 { color: #202020; font-size: 27px; margin: 0 0 8px; }
  h5 { color: #246F78; font-size: 19px; font-weight: 600; margin: 0 0 8px; }
  p { margin: 0 0 14px; }
  ul, ol { margin: 0 0 12px; padding-left: 1.1em; }
  li { margin-bottom: 9px; }
  strong { color: inherit; }
  a { color: #246F78; }
  code { background: #E9EEEE; border-radius: 5px; color: #202020; font-size: 0.86em; padding: 1px 7px; }
  pre { background: #111111; border: 0; border-radius: 12px; font-size: 21px; line-height: 1.55; margin: 0 0 16px; padding: 20px 24px; }
  pre code { background: none; color: #F6F6F6; font-size: 1em; padding: 0; }
  pre code span { color: inherit !important; }
  table { border-collapse: collapse; display: table; font-size: 25px; width: 100%; }
  section table th { background: none; border: 0; border-bottom: 2px solid #202020; color: #636363; font-size: 19px; font-weight: 600; padding: 6px 12px; text-align: left; }
  section table td { background: none; border: 0; border-bottom: 1px solid #DCDCDC; padding: 11px 12px; }
  section table tr, section table tr:nth-child(2n) { background: none; border: 0; }
  section table { border: 0; margin-bottom: 26px; }
  img.chart { display: block; width: 1140px; }
  .cols { display: grid; gap: 28px; grid-template-columns: 1fr 1fr; margin-bottom: 26px; }
  .cols > .card { align-self: start; }
  .cols.wide { grid-template-columns: 1.35fr 1fr; }
  .three { display: grid; gap: 22px; grid-template-columns: repeat(3, 1fr); }
  .card { background: #FFFFFF; border: 1px solid #DCDCDC; border-radius: 12px; font-size: 24px; padding: 20px 24px; }
  .card > :last-child { margin-bottom: 0; }
  .stats { display: grid; gap: 34px 30px; grid-template-columns: repeat(3, 1fr); margin-top: 14px; }
  .stat b { color: #246F78; display: block; font-size: 80px; letter-spacing: -0.03em; line-height: 1.05; }
  .stat { font-size: 25px; }
  .shot { border: 1px solid #DCDCDC; border-radius: 10px; display: block; width: 100%; }
  .caption { color: #636363; font-size: 21px; margin-top: 10px; }
  .flow { align-items: stretch; display: grid; gap: 14px; grid-auto-columns: 1fr; grid-auto-flow: column; margin: 6px 0 24px; }
  .flow > div { background: #FFFFFF; border: 1px solid #DCDCDC; border-radius: 12px; font-size: 22px; line-height: 1.35; padding: 16px 18px; }
  .flow b { display: block; font-size: 25px; margin-bottom: 5px; }
  .big { font-size: 118px; font-weight: 700; letter-spacing: -0.04em; line-height: 1; margin: 6px 0 14px; }
  .question { font-size: 32px; font-weight: 600; margin-bottom: 24px; }
  .tall { height: 440px; object-fit: cover; object-position: top; }
  .ladder { margin-top: -8px; }
  .small { font-size: 23px; }
  section.dense table { font-size: 23px; margin-bottom: 0; }
  section.dense table td { padding: 8px 12px; }
  .go { display: grid; gap: 24px; grid-template-columns: 230px 1fr; }
  section.dark .flow > div { background: #1E1E1E; border-color: #3A3A3A; }
  section.dark code { background: #2A2A2A; color: #F6F6F6; }
  section.dark { background: #111111; color: #F6F6F6; }
  section.dark h1, section.dark h3 { color: #FFFFFF; }
  section.dark h5, section.dark a { color: #7DCBD3; }
  section.dark::after, section.dark .caption { color: #A8A8A8; }
  section.dark .stat b, section.dark .big { color: #7DCBD3; }
  section.title { place-content: center normal; }
  section.title h1 { font-size: 82px; }
  section.title p { color: #D6D6D6; font-size: 28px; }
  .qr { background: #FFFFFF; border-radius: 12px; box-sizing: border-box; display: block; padding: 10px; width: 230px; }
---

<!-- _class: dark title -->
<!-- _paginate: false -->

# The (R)evolution of Tutors

From one npm package in 2016 to four repositories, and a way in for you

<!--
Welcome. This is the story of Tutors in three moves: ten years of steady evolution, six months of revolution, and an invitation. The revolution is mostly about trust: a clear architecture, releases we can defend, and a hardened product.

Every number in this deck was counted from git, GitHub and npm on 23 December 2026. The scripts that counted them are in presentation/tools, and the method is on the last slide.
-->

---

##### The whole story

# Ten years of evolution, six months of revolution

<img class="chart" src="img/timeline.svg" alt="Timeline from the first npm package in November 2016 to the ladder in December 2026">

<!--
The top bar is ten years. The bottom bar is the last six months, stretched out.

tutors 1.0.0 went to npm on 1 November 2016. tutors-ts, the TypeScript rewrite, followed on 6 June 2017 and tutors-json on 27 June 2019. The tutors-sdk/tutors repository opened on 26 June 2022, moved to SvelteKit on 6 January 2023 (PR 193) and to Svelte 5 in November 2024.

The mono-repo starts on 27 July 2026, the harness on 17 September, 17.0.0 ships on 14 October, Studio starts on 8 November, the ladder on 14 December and release-please on 18 December.
-->

---

##### Counted on 23 December 2026

# Tutors in numbers

<div class="stats">
<div class="stat"><b>727</b>releases, on npm and JSR</div>
<div class="stat"><b>5,503</b>commits since 2022, across six repositories</div>
<div class="stat"><b>1,493</b>merged pull requests</div>
<div class="stat"><b>26</b>people with a merged pull request</div>
<div class="stat"><b>2,839</b>tests in the mono-repo, from 27 in June</div>
<div class="stat"><b>7</b>languages, with Hindi the newest</div>
</div>

<!--
The six repositories are tutors, tutors-apps, tutors-mono-repo, tutors-release-harness, tutors-studio and tutors-ladder-repo. Commits include merges. tutors-apps began as a copy of tutors, so commits they share are counted once.

The 26 people are GitHub accounts with at least one merged pull request, bots left out. The languages are German, English, Spanish, French, Irish, Hindi and Italian.
-->

---

##### Part 1 · The npm years

# It started as 42 files, and the idea has not changed

<div class="cols">
<div>
<img class="shot" src="img/then-2016.png" alt="A course page built by the 2016 generator">
<p class="caption"><strong>2016.</strong> Built today with the real <code>tutors</code> 1.0.5 from npm.</p>
</div>
<div>
<img class="shot" src="img/now-2026.png" alt="The same course in the Tutors reader of December 2026">
<p class="caption"><strong>2026.</strong> The same folder in the 18.1 reader.</p>
</div>
</div>

A lecturer writes folders and markdown, and Tutors turns them into cards. Eamonn de Leastar published the first version on 1 November 2016. It already knew courses, topics, talks and labs.

<!--
Both pictures come from one folder of files. The left one was built for this deck by the unmodified December 2016 package, and it still runs. The right one is tutors 5.5.0 and the reader from the mono-repo.

tutors 1.0.0 had 42 files and five dependencies: commander, glob, marked, nunjucks and shelljs. Its models were course, topic, talk, lab, portfolio and learning object. A 2016 lecturer would still recognise the folder names today.
-->

---

##### Part 1 · The npm years

# 2017: rewritten in TypeScript

<div class="cols">
<div>

- `tutors-ts` first appears on **6 June 2017**, seven months after the first release
- It ships **110 times** by December 2019, more than any other Tutors package
- The course becomes a set of typed learning objects, the model we still use

</div>
<div class="card">

### Why it still matters

The first rung of the ladder teaches this same idea: a program reads your folder, builds a course in memory, and writes a website from it.

</div>
</div>

<!--
110 releases in two and a half years is nearly one a week. Each one was a lecturer needing something for a class and getting it.

Source is the npm registry's publish dates for tutors-ts, in tools/data.json.
-->

---

##### Part 1 · The npm years

# 2019: a course becomes data

<div class="flow">
<div><b>A folder</b>Markdown, images and PDFs, written by a lecturer</div>
<div><b>tutors.json</b>The whole course as one file, written by the generator</div>
<div><b>The reader</b>One web app that can show any course</div>
</div>

- `tutors-json` arrives on **27 June 2019**, and `tutors-html` keeps the plain website from April 2020
- Until then every course carried its own copy of the site. After it, one fix to the reader reached every course.
- Search, themes, sign-in and live classes all depend on this split

<!--
This is the biggest design decision in the history of Tutors. Everything after it, including the mono-repo's split between course and reader, follows from a course being data.

Dates are from npm. tutors-html is still what you get when you want a course with no server at all, and rung 1 of the ladder is built on that idea.
-->

---

##### Part 1 · The npm years

# 727 releases in ten years

<img class="chart" src="img/package-releases.svg" alt="Releases per year on npm and JSR, from 2016 to 2026">

<!--
Bars are releases per year, 525 on npm over 21 packages and 202 on JSR over eight. The gold lines show which npm package led each period.

The name comes full circle. The tutors package stopped in 2017 and came back on 13 December 2026 as version 5.4.0, one command to build, check and publish a course.

In June 2025 the course tools moved to JSR, a newer registry, and 2025 became the busiest year of all. They came home to npm in December 2026. There is a slide on why later.
-->

---

##### Part 2 · The open repositories

# The reader takes shape

| When | What changed |
|---|---|
| June 2022 | The `tutors-sdk/tutors` repository opens |
| October 2022 | Skeleton components, and the first Cypress tests |
| January 2023 | Moves to SvelteKit |
| July 2023 | Supabase stores student activity |
| November 2023 | Live presence, so you can see who is in class |
| January 2024 | The reader gets a repository of its own |
| November 2024 | Moves to Svelte 5 |

<!--
Seven big moves in two and a half years, by a team of two or three, while courses kept running on it.

Dates are from the commit history of tutors-sdk/tutors and tutors-apps. The SvelteKit move is PR 193. Presence ran on PartyKit at first.
-->

---

##### Part 2 · The open repositories

# Two people, and a wider circle

<img class="chart" src="img/people-by-year.svg" alt="Commits per year by person, 2022 to 2026">

<!--
Merge commits are left out here, so each bar is work rather than bookkeeping. Commits are counted by the author written on them.

Jordan Harrison and Eamonn de Leastar built the reader together in 2022 and 2023. Michael Kelly contributed 164 commits over 2023 and 2024.

Jordan's 2026 segment, without a label, is 140 commits. Jordan came back after two years and built the Paper design.

Claude in red is commits where the AI assistant is the author. Slide 39 is honest about how that works.
-->

---

##### Part 2 · The open repositories

# Then it rested on one person

<div class="cols">
<div>

<div class="big">97%</div>

of 2025's commits came from **Eamonn**: 360 of 371.

</div>
<div class="card">

### What that means

- Courses kept running all year
- 113 pull requests were still merged that year
- But one busy term, or one holiday, and progress would stop

</div>
</div>

Everything since has aimed at making Tutors easy for the **next** person to pick up.

<!--
This is thanks, not criticism. Eamonn kept Tutors alive for its lecturers and students more or less alone.

It is also the reason for everything that follows. Open source people call this the bus factor. Ours was one.

Commits exclude merges. The 113 merged pull requests are across tutors and tutors-apps in 2025.
-->

---

##### Part 2 · The open repositories

# June 2026, just before the change

<div class="stats">
<div class="stat"><b>9</b>commits in the month</div>
<div class="stat"><b>4</b>pull requests merged</div>
<div class="stat"><b>27</b>tests, all in one side repository</div>
</div>

&nbsp;

The code was spread over several repositories, so one change could need work in more than one place, and there was no obvious spot for a newcomer to start.

<!--
June 2026 in numbers, from tools/data.json. The 27 tests are those declared on 1 June in all the repositories that later became the mono-repo.

The product worked and was loved. What was missing was a way for more people to change it safely.
-->

---

<!-- _class: dark -->

##### Part 3 · One repository

# 27 July 2026: everything in one place

<div class="stats">
<div class="stat"><b>5</b>web apps: reader, catalogue, live, time and validator</div>
<div class="stat"><b>38</b>packages, each with one job</div>
<div class="stat"><b>1</b>install, one test command, one pull request per change</div>
</div>

&nbsp;

The reader, the generator, the shared components and the course tools now live together. A change to the course format and to the page that shows it lands in the same pull request.

<!--
This is where evolution turns into revolution. The mono-repo is the decision that made the next five months possible.

The package count is today's. The validator joined later in the year.
-->

---

##### Part 3 · One repository

# First we moved in, then we drew the lines

| | August | September | December |
|---|---|---|---|
| Packages | 16 | 25 | **38** |
| Boundary rules checked by CI | 0 | 7 | **16** |
| Grouped by | how it was packaged | how it was packaged | **what it does** |

- **16 September:** the first rules. An app may not reach into another app.
- **16 December:** all product code moves into five areas under `src/`
- The new shape was worked out **in the ladder first**. Rung 10 was the target.

<!--
The first import rules landed on 16 September 2026. More followed: no database client in browser code, no circular imports between packages, and sign-in kept behind one adapter so the provider can be swapped.

The December move changed no behaviour and renamed no package. It moved files and updated what pointed at them. docs/REPO-RESTRUCTURE.md has the design.

The columns are the repository on 6 August, 1 October (end of September) and 23 December. Rules are named rules in the dependency-cruiser configuration.
-->

---

##### Part 3 · One repository

# Guess where it lives, and be right

<div class="flow">
<div><b>course</b>What a course is: format, rules, generator</div>
<div><b>platform</b>Languages, settings, logging, permissions</div>
<div><b>services</b>Loading courses, sign-in, student data</div>
<div><b>ui</b>Components, themes, navigation</div>
<div><b>apps</b>The five websites and the command line</div>
</div>

- Five folders under `src/`. Each uses only itself and what is **to its left**.
- That is checked on every pull request, so the map cannot go out of date
- Want a new kind of card? Start in `course`. A new colour? `ui`. A new page? `apps`.

<!--
This is the layout since 16 December 2026, and every rung of the ladder uses the same folder names.

The one rule about direction is what lets you change something without knowing everything. If you work in ui, nothing in course can depend on you.

docs/ARCHITECTURE.md has a "Where to start" table for common tasks.
-->

---

##### Part 3 · One repository

# What students and lecturers got

<div class="cols">
<div>
<img class="shot tall" src="img/reader-quiz.png" alt="A quiz question with code in the Tutors reader">
</div>
<div>

- **Quizzes**, with code in the questions
- **Notebooks** that run in the page
- **Whiteboards** a class can draw on together
- **Locked topics**, opened when the lecturer is ready
- **A calendar**, a course tree and better search
- **High contrast** and dyslexia-friendly reading
- **Irish**, with **Hindi** in the next release

</div>
</div>

<!--
All of these shipped between August and December 2026, except Hindi, which was merged on 22 December, a day after 18.1.0. None of them needed a second repository.

The picture is a quiz from the test course the generator is checked against, which is why its name is deliberately awkward.
-->

---

##### Part 3 · One repository

# From 16.0 to 18.1 in five months

| Version | Shipped | Headline |
|---|---|---|
| 16.0 | August | One repository, and whiteboards |
| 16.1 | September | Locked topics, calendar, course wizard, Panopto video |
| 16.2 | September | Quizzes, and health checks for whoever runs it |
| 17.0 | 14 October | The Paper design, notebooks that run, new sign-in |
| 17.1 | 3 November | Sort and search the catalogue, safer student data |
| 18.0 | 12 December | The Validator, and one `tutors` command |
| 18.1 | 21 December | Richer code blocks, a locked-down database |

<!--
Sources are the CHANGELOG and the tags of tutors-mono-repo.

17.0 is the big visual change, by Jordan. 18.0 is the big change for authors: one npm command to build, check and publish a course.
-->

---

##### Part 3 · One repository

# The half year activity took off

<img class="chart" src="img/activity.svg" alt="Commits and merged pull requests per month, June 2022 to December 2026">

<!--
All six repositories together. September 2026 has the most commits, 681. October has the most merged pull requests, 205.

More pull requests were merged in 2026, 806, than in 2022 to 2025 together, 687.

Volume alone proves nothing, and AI tools explain part of it. The next three parts are about what kept that volume safe. December is counted to the 23rd.
-->

---

##### Part 4 · Release with confidence

# The harness asks one question

<div class="card question">Is every difference between this release and the last one intended?</div>

<div class="flow">
<div><b>Run both</b>The live version and the candidate, side by side</div>
<div><b>Use them</b>Automated students and lecturers visit both</div>
<div><b>Compare</b>Pages, pictures, network calls, headers, logs and speed</div>
<div><b>Explain</b>Each difference is traced to the change that caused it</div>
</div>

One find: error reports were being **thrown away** when a student closed the page.

<!--
Normal tests check what we thought of. The harness finds what we did not.

The example is mono-repo issue 353. Error reports sent as a page closed were refused in production with a 400. The harness saw it in the network log.

It currently has 1,903 tests of its own and is at version 1.69.0.
-->

---

##### Part 4 · Release with confidence

# Who checks the checker?

<div class="cols">
<div>

<div class="big">24</div>

faults we plant on purpose. The harness must catch **every one**, or it has no business judging a release.

</div>
<div class="card">

### And it judges itself first

Every night it compares the live version **with itself**. Anything that differs is noise, not a finding.

Without a clean run from the last seven days, it may warn but it may not fail a release.

</div>
</div>

The harness only sees published images, so the change it is judging **cannot quietly weaken it**.

<!--
The planted faults include a missing security header, a vulnerable package, a secret in the environment and an unsigned build. They are listed in mutants/mutants.yaml in the harness repository.

Comparing production with itself is called an A/A run. It is what turns "something moved" into "something moved because of you".

The harness started on 17 September 2026, four days before the mono-repo began telling it what was deployed.
-->

---

<!-- _class: dark -->

##### Part 4 · Release with confidence

# From 892 unexplained differences to none

<div class="cols">
<div>
<div class="big">892</div>

**28 September.** Next release against the live one. Most were real changes that nobody had written down.

</div>
<div>
<div class="big">0</div>

**22 December.** 18.0 against 18.1. Every difference traced to a change someone meant to make.

</div>
</div>

&nbsp;

This lets us release often without holding our breath.

<!--
The 892 was the forecast on 28 September against 16.2.2. 717 of them came from one change to the container image, and 155 from the Paper design.

The zero is the harness run of 22 December, 18.0.0 against 18.1.0, which passed.

Zero unexplained does not mean zero differences. It means each one has an owner and a reason.
-->

---

##### Part 4 · Release with confidence

# Then we wrote the release down

<div class="three">
<div class="card"><h3>3 August</h3>A release strategy. How branches, versions and candidates should work.</div>
<div class="card"><h3>27 September</h3>One page of standard work. Three roles, twelve steps, one owner for each.</div>
<div class="card"><h3>14 October</h3>17.0 is the first release cut after it, with the new design inside.</div>
</div>

&nbsp;

- Every step has a **done-when** that is a file or a recorded action, never a feeling
- **Stop the line:** if the harness fails a release, no score and no argument talks it back on
- "Human error" is never an accepted cause. It is where the questions start.

<!--
The page is release/SOP.md in the mono-repo. The roles are Captain, Reviewer and Contributors. The Reviewer must not have written any of the changes in the release.

The ideas are from Lean: standard work, stopping the line, going to look for yourself, and improving the system after every stop.

You cannot automate a process nobody has written down. This page is what made the next slides possible.
-->

---

##### Part 4 · Release with confidence

# Written down, we could see what hands forget

| Release | What slipped |
|---|---|
| 17.0 | The step that records what production runs was never done, so the harness kept judging against the old release |
| 17.1 | Went live with no version tag, so the harness judged the wrong release |
| 18.0 | Cut with no changes declared: **250** unexplained differences |

<div class="stats">
<div class="stat"><b>17</b>things to do by hand</div>
<div class="stat"><b>3 hours</b>of someone's attention</div>
<div class="stat"><b>7</b>were only paperwork</div>
</div>

<!--
These come from the mono-repo's own review of its release path in docs/RELEASES.md, and from the comments in deploy-pin-pr.yml.

None of these was carelessness. Each is a step a tired person skips once. That is the argument for a machine doing it.

The 17 count steps in the table of the 18.0.0 release. The seven that went are choosing the version, the branch, the version bump, the changelog headings, opening the release pull request, the hand-made tag and the hand-made GitHub release.
-->

---

##### Part 4 · Release with confidence

# release-please takes over the paperwork

<div class="flow">
<div><b>1. Merge</b>A pull request says what it changes, in its title and the changelog</div>
<div><b>2. Collect</b>One release pull request keeps the next version and its notes</div>
<div><b>3. Build</b>One click builds a candidate and signs its images</div>
<div><b>4. Judge</b>The harness sets the <strong>release gate</strong> on that exact commit</div>
<div><b>5. Ship</b>A person merges. Tag, release and images follow</div>
</div>

- The gate is **required**. No pass, no merge, and any new commit needs a new pass.
- **Hotfixes take the same road**, so the most hurried release is judged like every other
- People keep the judgement: is it ready, and do we go?

<!--
release-please arrived on 18 December 2026 (pull request 709). 18.1.0 on 21 December was the first release to go through it.

The version number comes from the pull request titles. A fix makes a patch, a feature makes a minor, a breaking change makes a major.

If somebody bypassed the gate, the release would be tagged but nothing would be promoted or published. Production would not change.
-->

---

<!-- _class: dark -->

##### Part 4 · Release with confidence

# Continuous delivery: 18.1 released in 56 minutes

<div class="flow">
<div><b>12:02</b>Eamonn cuts the candidate with one click</div>
<div><b>12:45</b>The harness passes it, and the gate goes green</div>
<div><b>12:58</b>Eamonn merges. The release is out 18 seconds later</div>
<div><b>13:03</b>A bot opens the pull request to put it live</div>
<div><b>Next day, 09:24</b>Eamonn merges that too</div>
</div>

- `main` is **always a release in waiting**. Every night the harness judges it as if we shipped today.
- The images we publish are **the exact build that was judged**, not a rebuild
- A person still presses the button, on purpose

<!--
The 56 minutes run from cutting the final candidate to the published release. The times are UTC on 21 and 22 December 2026, from the workflow runs, the gate status, the release and the pull requests (737 for the release, 742 for going live).

It was not perfect. It took a second candidate, and one small job after the release, which keeps a copy of the released code on a branch, failed. A fix is waiting in pull request 744.

This is continuous delivery, not continuous deployment. We can ship at any time, and a person decides when. After the final merge, someone still rolls it out, on Netlify or Kubernetes, and confirms it. Netlify builds its own copy from the released commit. npm publishing also waits for an approval.

From a release strategy on 3 August to this took under five months.
-->

---

##### Part 5 · Modern tools

# To JSR, and home to npm

<div class="flow">
<div><b>June 2025</b>The course tools move to JSR, a new registry for TypeScript, and to Deno</div>
<div><b>202 releases</b>Eight packages in fifteen months, from the old repos and then the mono-repo</div>
<div><b>12 December 2026</b>One pull request brings everything back to npm and Node</div>
</div>

- JSR suited the code. It also meant **every lecturer and every build needed Deno**.
- Now a course needs one command and nothing extra: `npx tutors@5 build`
- One runtime to install, test and secure. The move removed **3,484 more lines** than it added.
- The old JSR versions stay online, so older courses still build

<!--
The first JSR release was on 12 June 2025 and the last on 17 September 2026. The return is pull request 641, merged on 12 December 2026, and tutors 5.4.0 reached npm the next day.

This was not a mistake so much as an experiment that taught us something. JSR publishes TypeScript as it is written, which was a real gain. The cost landed on lecturers, and they come first.

The pull request changed 168 files, with 2,627 lines added and 6,111 removed.
-->

---

##### Part 5 · Modern tools

# The whole toolbox moved up

| | August 2026 | Today |
|---|---|---|
| TypeScript | 6.0 | **7.1** |
| Node.js | 18 or newer | **26** |
| SvelteKit | 2 | **3.5** |
| Vitest | 4 | **5** |
| Linting | not set up | **oxlint and ESLint 10** |
| Course tools | Deno and JSR | **Node and npm** |

**TypeScript 7.1 landed on 23 December.** It is the only TypeScript we use now, and it ships with the next release. The same type check went from **11.6 to 2.7 seconds**.

<!--
August is the repository on 7 August 2026. Today is main on 23 December. 18.1 still has TypeScript 6 and SvelteKit 3.1 inside.

TypeScript 7 is the compiler rewritten in Go. Getting there took a chain of pull requests: 656 took the old compiler out of our linting and checks, 658 dropped a build step, 757 moved SvelteKit, and 765 made 7.1 the only version.

The timing is one type check of six projects on the same machine, TypeScript 6 against 7, measured in pull request 662. That work landed as part of 765.

For a newcomer this means current tools, and skills that are worth having elsewhere.
-->

---

##### Part 5 · Modern tools

# Current every week, patched in days

<div class="cols">
<div>

<div class="big">7 of 11</div>

security-fix pull requests merged **within a day**. The slowest took six.

</div>
<div class="card">

### How it works

- **Dependabot** looks every Monday. It has opened 97 pull requests since August.
- Ordinary updates **wait a week**, so others find the bad ones. Security fixes do not wait.
- Every pull request is **audited** for known holes
- An image with a serious hole that has a fix **is blocked**

</div>
</div>

**Latest:** a serious parse5 hole, fixed and merged in 23 hours.

<!--
The 11 are mono-repo pull requests merged since August whose title names a CVE, a vulnerability or an advisory. Time is from opening to merging. One of them (547) replaced an earlier pull request opened four days before. The slowest, 652, only touched development tools.

Of the 97 Dependabot pull requests, 22 were merged as they were. We usually roll the rest into one combined, tested pull request a week, or a newer version overtakes them.

parse5 is CVE-2026-133245, pull request 749, 23 hours from opening to merging. It is on main and reaches students with the next release.

The audit is pnpm audit, and the image scanner is Trivy.
-->

---

##### Part 6 · Hardened

# Hardened, layer by layer

<div class="cols">
<div class="card">

### What we build with

GitHub Actions pinned to exact versions. Images signed, with a list of what is inside and proof of where they were built.

</div>
<div class="card">

### Student data

Every public table has row-level security. Student data goes through our own server, and signed-out access is switched off in the database.

</div>
<div class="card">

### Where it runs

Containers run without root, on a read-only disk, and report whether they are healthy.

</div>
<div class="card">

### The code itself

Scanners look for unsafe code, unsafe workflows and vulnerable packages.

</div>
</div>

**OpenSSF security score:** 6.4 in August, **8.3 out of 10** in December.

<!--
Dates: workflow hardening on 29 August, CodeQL and Scorecard on 31 August, containers on 15 September, signing and the list of contents (SBOM) on 19 September, row-level security on every public table on 24 September, build provenance on 16 October, and the database lockdown in 18.1 on 21 December.

The score is OpenSSF Scorecard, an outside measure of open source security practice. 6.4 is from 31 August and 8.3 from 16 December, both recorded in docs/security/scorecard-baseline.md.

The scanners are CodeQL, zizmor, Trivy and SonarCloud.
-->

---

##### Part 6 · Hardened

# One container image, from laptop to cluster

<div class="flow">
<div><b>1. Build</b>One recipe builds every app, on a base fixed to an exact version</div>
<div><b>2. Inspect</b>Each image is scanned, then started and tested, on every pull request</div>
<div><b>3. Sign</b>It carries a signature, a list of contents and proof of where it was built</div>
<div><b>4. Promote</b>The image the harness judged is the one we release</div>
</div>

- **Locked down:** no root, a read-only disk, and no package manager inside
- **Same image everywhere:** settings come from outside, so no secret is baked in
- **No gap when it updates:** two copies run, and an old one stops only when a new one is healthy

tutors.dev runs on Netlify today. The images are for the harness, and for **anyone who wants to host Tutors themselves**.

<!--
Containers arrived on 15 September 2026. Four apps are published to quay.io: reader, catalogue, live and time. The validator is built and tested as a container in CI, but not published.

They are built for both Intel and ARM machines. There are Kubernetes files for a plain cluster and for OpenShift.

The scanner is Trivy, the signature is cosign, the list of contents is an SPDX SBOM, and the proof of origin is SLSA build provenance.

The two copies and the rolling update apply to the Kubernetes setup. To try it on a laptop, use the compose file in the root of the mono-repo.
-->

---

##### Part 6 · Hardened

# An outage that became a check

<div class="flow">
<div><b>What happened</b>17.1 needed two new settings. Production did not have them.</div>
<div><b>What we saw</b>The health check said fine, while part of the reader answered with errors.</div>
<div><b>What changed</b>An app now names what it is missing, and reports itself unhealthy.</div>
</div>

- A Netlify build with a missing setting **fails**, so the working version stays up
- On Kubernetes, the old copies keep running until the new ones are ready
- CI fails if the code reads a setting nobody has declared

This is the habit behind the whole part: **fix it once, then make it impossible to repeat.**

<!--
This was 3 November 2026. The change was written the same day, with seven new requirements, Rules 0683 to 0689.

The missing settings were a database key and a list of allowed addresses. Every setting had been marked optional, so nothing complained.

Tell this one honestly. A project that shows its outages is one a newcomer can trust.
-->

---

##### Part 6 · Hardened

# Three rounds of checks

<div class="three">
<div class="card"><h3>Every pull request</h3><strong>43 checks</strong>, about 11 minutes. Types, tests, security, accessibility, containers, and the course tools on Windows and Linux.</div>
<div class="card"><h3>Every merge</h3>The checks run again on <code>main</code>. New images are built, scanned and signed, and the release pull request updates itself.</div>
<div class="card"><h3>Every night</h3>The slow ones, about 80 minutes. Full journeys in three browsers, load, time zones and mutation tests. Then the harness compares <code>main</code> with the live version.</div>
</div>

<br>

- **Quick checks block a merge.** Slow ones report the next morning.
- Nothing merges until the checks are green **and a person approves**

**Still improving:** the nightly was red most nights until 19 December. Since then, three of five runs passed and two ran out of time.

<!--
43 is the number of checks that ran on pull request 765, the TypeScript 7.1 change, on 23 December. Five more were skipped because they did not apply. A documentation change runs fewer.

11 minutes is the median for the main CI workflow over the last 96 pull request runs that passed first time.

The nightly has nine test jobs, and all nine passed on 22 December. Of 142 scheduled nights since August, 10 were fully green. Say so if you are asked. The two that ran out of time were the mutation run, and pull request 753, still open, gives it longer.

The harness has its own nightly run. It compares the live version with itself first, then with main.
-->

---

##### Part 6 · Hardened

# From 27 tests to 2,839

<img class="chart" src="img/tests.svg" alt="Declared tests from June to December 2026">

<!--
These are declared tests in the product code, counted the same way at each date.

The first two points are the old repositories. The jump in August is a proper test framework. The jump in September is work on tests that must be able to fail.

The harness adds 1,903 tests of its own and Studio adds 456. Coverage floors rose from 59 to 88 percent of statements, and CI fails if they drop.
-->

---

<!-- _class: dense -->

##### Part 6 · Hardened

# Every kind of test answers a different question

| Kind | The question | How many |
|---|---|---|
| **Unit** | Does each piece do its job? | 2,001 |
| **Behaviour** | Does Tutors do what we promised? | 919 scenarios |
| **Browser** | Can a person use it, with a keyboard too? | 154 |
| **Contract** | Did we break something others rely on? | 128 |
| **Property** | What about input nobody thought of? | 70 |
| **Platform** | Is it secure, fast and healthy once it runs? | 372 |
| **Repository** | Are the structure, docs and tests in order? | 114 |
| **Mutation** | Would the tests notice a mistake? | 29 packages scored |

<!--
The six plain numbers add up to the 2,839 on the slide before. Behaviour scenarios are counted separately, and some of the browser tests prove one of those scenarios.

By folder: unit is tests/unit. Browser is the apps' own browser tests and tests/e2e-stack. Contract and property are tests/contract and tests/fuzz. Platform is conformance, performance, observability and security. Repository is suite-health, architecture, generator, completeness and mutation.

The house rule is that no kind of test joins the suite until someone has watched it fail on purpose.
-->

---

##### Part 6 · Hardened

# Requirements you can run

```gherkin
@rule-0669 @ears-ubiquitous
Rule: The reader shall show a fenced code block written under
      a quiz question as part of that question.

  Scenario: A question carries a JavaScript snippet
```

<div class="three">
<div class="card"><h3>Plain English</h3>One sentence with exactly one "shall". A lecturer can read it and disagree with it.</div>
<div class="card"><h3>It runs</h3>Each rule has scenarios that drive the real product, on every pull request.</div>
<div class="card"><h3>521 so far</h3>From none in mid September. Studio has 451 of its own.</div>
</div>

<!--
The sentence form is called EARS, the Easy Approach to Requirements Syntax. The scenarios are Gherkin.

New behaviour starts with a rule that fails, then the code that makes it pass. Rule numbers are never reused, so a number in an old pull request always means the same thing.

There are 919 scenarios in the mono-repo.
-->

---

##### Part 6 · Hardened

# Tests that are tested

```js
if (today >= week.start) show(week);    // our code
if (today >  week.start) show(week);    // the same line, broken on purpose
```

Every night a tool plants small mistakes like this one. If every test still passes, **we have found a gap**.

<div class="three">
<div class="card"><h3>21 of 29 packages</h3>catch at least 80% of the planted mistakes. The weakest are a good place to start.</div>
<div class="card"><h3>Feed it nonsense</h3>Property tests throw random courses, labs and calendars at the code.</div>
<div class="card"><h3>Floors only rise</h3>When a score or coverage goes up, the minimum goes up with it.</div>
</div>

<!--
This is mutation testing, with a tool called Stryker. The two lines are an example, not code from the repository: a week that starts today would disappear.

Scores are from the nightly of 22 December, the latest full set. Quiz, tutors-lite and realtime-supabase catch everything. The weakest are privacy at 0, ui-primitives at 28 and themes at 46 percent. Pull requests 759, 761 and 763 improve three of the weak ones and are waiting for review. Privacy has nobody on it.

Changed code is also mutated on every pull request, so a gap shows up before the merge. Rung 9 of the ladder teaches this with a worked failure.
-->

---

##### Part 6 · Hardened

# Someone else reads every change

<img class="chart" src="img/reviews.svg" alt="Mono-repo merges approved by another person, by month">

<!--
In August and September almost nothing was reviewed: 5 approvals in 200 merges. We were moving fast and it was a real weakness.

The last merge without an approval was on 11 October 2026. Since then every merge to the mono-repo has been approved by someone other than its author. That is a rule on the branch, not a habit.

It is good news for a newcomer too. Somebody will read what you send. July's six merges are left off the chart; none had an approval.
-->

---

##### Part 7 · The family

# Four repositories, one job each

<img class="chart" src="img/family.svg" alt="Studio, the mono-repo, the release harness and the ladder, and what passes between them">

<!--
The mono-repo is the product. Studio is for lecturers who would rather not open a terminal. The harness, which we have met, decides whether a release is safe. The ladder is for you.

They are separate because they change for different reasons and at different speeds. They stay in step through published things: npm packages, signed images and release files, never through copied code with local edits.
-->

---

##### Part 7 · The family

# Studio: Tutors without the terminal

<div class="cols wide">
<div>
<img class="shot" src="img/studio-plan.png" alt="Studio lists one problem in a course and shows the changes it will make before making them">
</div>
<div>

- A desktop app for **Windows, macOS and Linux**
- Shows a course folder the way Tutors reads it
- Says what is wrong in a lecturer's words
- **Shows the plan first**, and changes nothing until you accept it

**23 days** from first commit to 1.0

</div>
</div>

<!--
First commit on 8 November 2026, 1.0.0 on 1 December. 1.0.1 is the latest release.

It could be built that quickly because it borrows. The rules that check a course are the mono-repo's own package, so Studio, the command line and the reader always agree.

The picture shows the course check. It proposes renaming a folder and adding a missing file, and waits.
-->

---

##### Part 7 · The family

# How we build with AI, honestly

<div class="cols">
<div>

<div class="big">3 in 4</div>

mono-repo commits carry **Claude** as co-author: 739 of 980.

</div>
<div class="card">

### What keeps it safe

- A requirement is written first, in words a person can check
- The same tests, floors and harness apply to everyone
- A person approves every merge to the mono-repo
- `AGENTS.md` gives an AI assistant the same rules as people

</div>
</div>

You can use an AI assistant here or not. **The bar is the same either way.**

<!--
Counted from the co-author line in commit messages, merges left out. It says Claude took part, not how much of each commit it wrote.

The volume in the activity chart and the discipline in this part belong together. Without the tests, the reviews and the harness, that speed would have been a liability.

In Studio and the harness, Claude also merges its own pull requests once every check is green, and Leigh reviews afterwards. The mono-repo always has a person approving first.
-->

---

##### Part 8 · Open the door

# Clean, and kept clean

| | Before | Now |
|---|---|---|
| Things in the top folder | 52 | **39** |
| Known problems still allowed | 169 | **36** |
| Code covered by tests, at minimum | 59% | **88%** |
| "TODO" notes left in the code | | **0** |

Clean is not a one-off tidy. The known problems and the coverage are checked on every pull request, so they cannot get worse by accident.

<!--
The top folder went from 52 entries to 39 in the restructure of 16 December. The known problems are the baseline lists the checks tolerate, on the same lists between 28 September and 23 December. A newer portability list of 78 entries is not included in the 36.

The coverage figure is the floor for statements that CI enforces. TODO and FIXME were searched for in src. The first and last rows are counts, not CI checks.
-->

---

##### Part 8 · Open the door

# Ten minutes to a running course

```bash
git clone https://github.com/tutors-sdk/tutors-mono-repo.git
cd tutors-mono-repo
npm install --global "$(node -p "require('./package.json').packageManager")"
pnpm install
cp .env.example .env
pnpm dev
```

- Open `localhost:5173/course/reference-course` and you are looking at a real course
- **No account, no database, no keys.** You need Node and an internet connection.
- `docs/COURSE-PAGE-WALKTHROUGH.md` follows that page through the code, file by file

<!--
These are the six commands of the README's quick start, and ten minutes is its own estimate. It needs Node 26.13 or newer. The long third line installs the exact version of pnpm the project uses.

In October we walked through this as a brand new contributor, wrote down everything that went wrong, and fixed the guide (pull request 555).
-->

---

##### Part 8 · Open the door

# People have already walked in

<div class="cols">
<div>

Five people new to Tutors have had a pull request merged in the mono-repo.

- **Irish**, by Hazey000
- **Hindi**, by TheVoidJulius
- **Accents restored** in four languages, by ump45nose
- **Missing translations** for sign-in, by pollychen-lab
- **Broken cards fixed**, by Danny-cert-AI

</div>
<div class="card">

### Notice what they are

Small, clear and useful. A language you speak. A card that looked wrong. Nobody had to understand the whole system first.

**Hindi was merged on 22 December.** It is the newest thing in Tutors.

</div>
</div>

<!--
Names are GitHub names. The pull requests are 85 and 86, 667, 259, 248, and 191, 193, 194 and 201.

Hindi will not stay the newest for long, so check that line before you present.

Thank them by name when you present this. They are the proof that the door is open.
-->

---

<!-- _class: dark -->

##### Part 9 · Your turn

# Tutors is 38 packages. Start with one.

The ladder takes the system apart and builds it again in front of you.

<div class="flow">
<div><b>See one part alone</b>Rung 1 is a folder, a program and a website. No server, no account, no database.</div>
<div><b>Read the real thing</b>Each rung is Tutors with the later parts taken out, not a toy made for teaching.</div>
<div><b>Watch it grow up</b>Each rung adds one idea, and the checks that make it fit for real classes.</div>
</div>

Stop at any rung. You will understand that much of Tutors, **and you can already help with it**.

<!--
This is the turn from our story to theirs. Slow down here.

Most people who open a large repository close it again, because nothing tells them where to begin. The ladder is our answer. It is written for people who already publish a course and have never looked inside.

You do not need to finish it. Someone who stops at rung 6 knows enough to fix a page in the reader.
-->

---

##### Part 9 · Your turn

# From one part to production quality

| Rungs | The part, on its own | What made it production quality |
|---|---|---|
| **1 to 3** | A folder becomes a website | A published format, a validator, clear boundaries |
| **4 to 6** | A reader in the browser | Six languages, keyboard use, accessibility checks |
| **7 and 8** | Sign-in, data and live classes | Permission checks on the server and in the database |
| **9** | No new features at all | Planted mistakes, random input, floors that only rise |
| **10** | The full system | Every app and package, in the layout we use today |

About **3,000 lines** of code at rung 1, **21,000** at rung 8 and **39,000** in the real product.

<!--
Read the middle column first: it is Tutors in pieces. The right-hand column is what we had to learn to run it for real classes, one lesson at a time.

Rungs 1 to 9 install, run and pass their own checks. Rung 10 is the full layout to read, and its own checks do not pass yet. Pull request 15 in the ladder repository fixes that.

Lines are TypeScript, Svelte, JavaScript and CSS under src, without tests. The exact counts are 2,990, 21,426 and 38,543. The release harness, containers and nightly runs live in the mono-repo, not in the ladder.
-->

---

##### Part 9 · Your turn

# The ladder: ten rungs into Tutors

<img class="chart ladder" src="img/ladder.svg" alt="The ten rungs of the ladder, from a static site to the full system">

<!--
Here is the whole climb. Each rung adds one idea to the one before. Rungs 1 to 9 are complete, working versions of Tutors that you can install, run and read.

Rung 1 is about 2,900 lines of TypeScript. Its reading order takes you through about 700 of them.
-->

---

##### Part 9 · Your turn

# Your first evening

```bash
git clone https://github.com/tutors-sdk/tutors-ladder-repo.git
cd tutors-ladder-repo/rung-01-static-site
pnpm install
cd ~/my-course      # a course you have actually taught
node /path/to/rung-01-static-site/src/apps/cli/main.ts website
```

<div class="three">
<div class="card"><h3>First, see it work</h3>Open <code>html/index.html</code>. That is your own course, built by code you can read.</div>
<div class="card"><h3>Then change it</h3>Pick a new colour in <code>site/styles.ts</code> and build again. It takes thirty seconds.</div>
<div class="card"><h3>Then break it</h3>Cross a boundary on purpose, run <code>pnpm check</code> and watch it object.</div>
</div>

<!--
No course to hand? There are two in tests/fixtures, minimal-course and demo-course.

These are the first and last exercises in rung 1's README. In between, you show a new field from your markdown and add a new kind of learning object. By then you have touched both halves of the generator.
-->

---

<!-- _class: dark -->

##### Part 9 · Your turn

# Pick a rung, then pick an issue

<div class="cols">
<div class="go">
<img class="qr" src="img/qr-ladder.svg" alt="QR code for the ladder repository">
<div>

### 1. Climb

Start at rung 1. Stop when you have learned enough.

[tutors-ladder-repo](https://github.com/tutors-sdk/tutors-ladder-repo)

</div>
</div>
<div class="go">
<img class="qr" src="img/qr-issues.svg" alt="QR code for the mono-repo's issues">
<div>

### 2. Join in

Choose an issue, or open one about what annoys you.

[tutors-mono-repo issues](https://github.com/tutors-sdk/tutors-mono-repo/issues)

</div>
</div>
</div>

&nbsp;

**You teach with it, or you learned with it. You already know what it should do.** Fix a sentence, add your language, or build the thing your class needs. Someone will read it, and help you land it.

<!--
The ask is one evening on rung 1, then one small pull request.

Say it plainly: in 2025 this rested on one person. Twenty-six people have a merged pull request in Tutors. Be the twenty-seventh.

Leave this slide up during questions so people can scan the codes.
-->

---

##### Appendix

# How the numbers were counted

<div class="cols small">
<div>

- **When:** 23 December 2026, on each default branch
- **Commits:** all of them, merges included. Shared history between `tutors` and `tutors-apps` counts once.
- **By person:** merges left out, and one person's several names joined
- **People:** GitHub accounts with a merged pull request, bots left out

</div>
<div>

- **Tests:** tests declared in the code, so a test that runs over ten examples counts once
- **Reviewed:** approved by an account other than the author
- **Releases:** every version still listed on npm. JSR is counted the same way.

</div>
</div>

Count them again with `presentation/tools/collect.py`, then redraw the charts with `charts.py`.

<!--
tools/data.json holds every count behind the charts. If somebody questions a number, it is there.
-->
