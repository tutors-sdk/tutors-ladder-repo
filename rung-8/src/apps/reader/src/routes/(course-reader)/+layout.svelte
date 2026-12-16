<script lang="ts">
  import CourseShell from "@tutors/ui-navigators/TutorsShell.svelte";
  import { onDestroy, type Snippet } from "svelte";
  import { presenceService } from "@tutors/community";
  import { tutorsConnectService } from "@tutors/connect";
  import { currentCourse, isEducator, contentLocks, locksLoaded, tutorsId } from "@tutors/runes";
  import { rbacService, isLoRouteLocked } from "@tutors/rbac";
  import { afterNavigate, beforeNavigate, goto } from "$app/navigation";
  import { page } from "$app/state";
  import { registerCompanionIcons } from "@tutors/themes";
  import { revealMatches } from "@tutors/ui-navigators/search/resource-search";

  /**
   * Every course page sits in the shell. Lifted from the mono-repo's (course-reader) layout: a course
   * becoming current is a course visit (its locks, the reader's role in it, the visit recorded), and a
   * student who arrives at a locked page is sent to the course's home, and each page a student arrives
   * at is a learning event, reported to presence when they share it. Upstream the learning event also
   * feeds analytics, with a 30-second activity timer (rung 10).
   *
   * The redirect is a teaching aid, not access control: tutors.json is public, and a student who reads
   * it, or turns locks off in their own browser, sees everything. What only the server decides is who
   * may change a lock.
   */
  type Props = { children: Snippet };
  let { children }: Props = $props();

  onDestroy(() => {
    presenceService.stopPresenceListener();
  });

  // Ladder change: upstream the course service registers a course's own companion icons while it
  // decorates the course, which makes a service import the UI's themes. Here the app does it, as a
  // course becomes current and before the course navigation draws the companions.
  $effect.pre(() => {
    if (currentCourse.value) registerCompanionIcons(currentCourse.value);
  });

  let lastCourseId = "";
  let roleLoadedForCourse = "";
  $effect(() => {
    const course = currentCourse.value;
    const courseId = course?.courseId;
    if (!courseId) return;

    if (courseId !== lastCourseId) {
      tutorsConnectService.checkWhiteList();
      tutorsConnectService.courseVisit(course);
      lastCourseId = courseId;
      roleLoadedForCourse = "";
      tutorsConnectService.learningEvent(page.params);
      return;
    }
    tutorsConnectService.learningEvent(page.params);

    // Sign-in can finish after the course is current (the root layout reconnects without waiting),
    // so the role is worked out again once the reader is known.
    const login = tutorsId.value?.login;
    if (course.hasEnrollment && login && roleLoadedForCourse !== courseId) {
      rbacService.loadRole(login, courseId, course);
      rbacService.checkLecturerStatus(course);
      roleLoadedForCourse = courseId;
    }
  });

  // Mid-flight, the destination's learning object is in place before `page.params` is, so the effect above
  // would report the page being left paired with the one being arrived at. Hold reports until it lands.
  // A navigation can still be cancelled after this (the quiz asks before a student leaves it), and a
  // cancelled one never reaches afterNavigate, so its rejection releases the hold.
  beforeNavigate(({ willUnload, from, to, complete }) => {
    if (willUnload) return;
    const attempt = tutorsConnectService.navigating(from?.url?.pathname, to?.url?.pathname);
    complete.catch(() => tutorsConnectService.navigationAbandoned(attempt));
  });

  let leaving = "";

  /** Send a student on a locked page to the course's home. True when it did. */
  function leaveLockedPage(pathname: string | undefined): boolean {
    if (!currentCourse.value?.hasEnrollment || isEducator.value || !locksLoaded.value || !pathname) return false;
    const courseHome = `/course/${currentCourse.value.courseId}`;
    if (pathname === courseHome) return false;
    const lo = currentCourse.value.loIndex?.get(pathname);
    const blocked = lo ? rbacService.isLoLocked(lo) : isLoRouteLocked(pathname, contentLocks.value);
    // Once: the course page's load makes the course current again on the way, which runs this check
    // again, and a second goto would cancel the first.
    if (blocked && leaving !== pathname) {
      leaving = pathname;
      void goto(courseHome, { replace: true }).finally(() => (leaving = ""));
    }
    return blocked;
  }

  // Ladder change: upstream checks only after a navigation, and on a page opened directly (a link,
  // a bookmark, a reload) the locks are still loading then, so a student stayed on a locked page. The
  // check runs again here once the locks have loaded, and whenever they or the reader's role change.
  $effect(() => {
    void [locksLoaded.value, contentLocks.value, isEducator.value];
    leaveLockedPage(page.url.pathname);
  });

  afterNavigate(({ from, to }) => {
    // The effect above runs again whenever the course, the learning object or the id resolves. This is
    // the one signal that says the student actually went somewhere, so it is what separates a second
    // visit to a page from the same visit being re-reported.
    tutorsConnectService.navigated(from?.url?.pathname, to?.url?.pathname);
    tutorsConnectService.learningEvent(page.params);
    if (leaveLockedPage(to?.url?.pathname)) return;
    const elemPage = document.querySelector("#content-panel");
    if (elemPage && window.innerWidth >= 600) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      elemPage.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
    // Move keyboard focus to the new page's content, unless the page has already
    // placed it on purpose (an element marked data-autofocus).
    // Pages mount before this runs, so without the check focus is taken straight back.
    const main = document.getElementById("main-content");
    const active = document.activeElement;
    const placedByPage = active instanceof HTMLElement && active.hasAttribute("data-autofocus") && !!main?.contains(active);
    if (!placedByPage) main?.focus({ preventScroll: true });
    // Arriving from a search result (?highlight=words): highlight the words and scroll to the first match once
    // the page has rendered (an empty value clears the last page's highlight). Rule 0058.
    const words = page.url.searchParams.get("highlight") ?? "";
    if (main) {
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      requestAnimationFrame(() => revealMatches(main, words, behavior));
    }
  });
</script>

<svelte:head>
  <title>{currentCourse?.value?.title}</title>
</svelte:head>

<CourseShell>
  <span id="content-panel"></span>

  {@render children()}
</CourseShell>
