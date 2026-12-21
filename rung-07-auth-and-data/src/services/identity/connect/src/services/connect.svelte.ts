/**
 * Authentication and user connection management service.
 * Handles signing in and out, the signed-in reader's course list, and what a course visit sets off:
 * the course's locks, the reader's role in it, and the visit itself.
 * Supports both authenticated and anonymous modes.
 *
 * Lifted from the mono-repo and trimmed of what later rungs bring: presence, sharing it and the
 * reader's sentiment (rung 8), and learning events and the 30-second activity timer (analytics,
 * rung 10). Ladder change: the student record is written through the data API here. Upstream the
 * same call goes through `@tutors/community`'s supabase-client.ts, which on this rung holds only the
 * anonymous database client.
 */

import { browser } from "$app/env";
import { goto } from "$app/navigation";
import type { Course } from "@tutors/model";

import * as env from "$app/env/public";

import { tutorsId, currentCourse } from "@tutors/runes";
import { rbacService } from "@tutors/rbac";
import { localStorageProfile } from "./localStorageProfile.ts";

import { updateCourseList } from "../utils/allCourseAccess.ts";
import { type ConnectUser, type CourseVisit, type TutorsConnectService } from "../types.ts";
import { supabaseProfile } from "./supabaseProfile.svelte.ts";
import { dataApi } from "@tutors/data-api";
import log from "@tutors/logger";

/** Global anonymous mode flag, controlled by environment variable */
let anonMode = false;

/** Global flag to disable analytics in case of database issues*/
export let analyticsEnabled = true;

if (env.PUBLIC_ANON_MODE === "TRUE") {
  anonMode = true;
}

export const tutorsConnectService: TutorsConnectService = {
  /** Active user profile implementation */
  profile: localStorageProfile,
  identityClient: null,
  /** Local anonymous mode flag */
  anonMode: false,

  /**
   * Initiates GitHub OAuth authentication flow
   * @param redirectStr - URL to redirect to after successful authentication
   * @returns Promise from auth provider
   */
  async connect(redirectStr: string) {
    if (!this.identityClient) throw new Error("Identity client is not configured");
    return this.identityClient.signIn(redirectStr);
  },

  /**
   * Re-establishes user session and connections
   * Switches to Supabase profile and handles course redirects
   * @param user - User identity to reconnect
   */

  async reconnect(user: ConnectUser) {
    if (anonMode) return;
    if (user) {
      this.profile = supabaseProfile;
      // `share` and `sentiment` are what presence shows of a reader (rung 8); nothing reads them yet.
      tutorsId.value = { ...user, share: "true", sentiment: "neutral" };
      // PUT /api/me creates or refreshes the reader's row from the session: name, email and picture.
      // Upstream this also sends the sentiment and online status, which arrive with presence.
      addOrUpdateStudent().catch((err) => log.error("Failed to update student record:", err));
      if (browser) {
        if (localStorage.loginCourse) {
          const courseId = localStorage.loginCourse;
          localStorage.removeItem("loginCourse");
          goto(`/course/${courseId}`);
        }
      }
    }
  },

  /**
   * Terminates user session
   * @param redirectStr - URL to redirect to after logout
   */
  async disconnect(redirectStr: string) {
    if (!this.identityClient) throw new Error("Identity client is not configured");
    return this.identityClient.signOut(redirectStr);
  },

  /**
   * Records a course visit and manages associated services
   * Handles auth redirects for protected courses
   * @param course - Course being visited
   */
  courseVisit(course: Course) {
    // Locks gate what students can see, so they must load even in anonymous mode -
    // otherwise `locksLoaded` never becomes true and the course renders empty.
    if (course.hasEnrollment) {
      void rbacService.loadContentLocks(course.courseId);
    } else {
      rbacService.clear();
    }
    if (anonMode) return;
    // A course that turns the person away is not one they visited, so it stays out of their Recently accessed.
    if (analyticsEnabled && !turnsAway(course)) {
      updateCourseList(course);
      this.profile.logCourseVisit(course);
    }
    if (course.authLevel! > 0 && !tutorsId.value?.login) {
      localStorage.loginCourse = course.courseId;
      goto(`/auth`);
    }
    if (course.hasEnrollment && tutorsId.value?.login) {
      rbacService.loadRole(tutorsId.value.login, course.courseId, course);
      rbacService.checkLecturerStatus(course);
    }
  },

  /**
   * Adds course to user's favorites
   * @param courseId - Course to favorite
   */
  async favouriteCourse(courseId: string) {
    await this.profile.favouriteCourse(courseId);
  },

  /**
   * Removes course from user's favorites
   * @param courseId - Course to unfavorite
   */
  async unfavouriteCourse(courseId: string) {
    await this.profile.unfavouriteCourse(courseId);
  },

  /**
   * Deletes a course visit record
   * @param courseId - Course visit to delete
   */
  async deleteCourseVisit(courseId: string) {
    await this.profile.deleteCourseVisit(courseId);
  },

  /**
   * Retrieves user's course visit history
   * @returns Promise resolving to array of course visits
   */
  getCourseVisits(): Promise<CourseVisit[]> {
    return this.profile.getCourseVisits();
  },

  checkWhiteList(): void {
    const course = currentCourse.value;
    if (course && turnsAway(course)) goto(`/`);
  }
};

/**
 * A course that needs a sign-in and has a whitelist turns away everyone not on the whitelist or among its
 * educators, including someone not yet signed in.
 */
function turnsAway(course: Course): boolean {
  if (!course.authLevel || course.authLevel < 1) return false;
  const whitelist = course.enrollment?.whitelist;
  if (!whitelist || whitelist.length === 0) return false;
  const login = tutorsId.value?.login;
  if (!login) return true;
  return !(course.enrollment?.educators?.includes(login) ?? false) && !whitelist.includes(login);
}

/**
 * Creates or refreshes the signed-in reader's row. Upstream `addOrUpdateStudent` in community's
 * supabase-client.ts, trimmed of the sentiment and online status it also sends (presence, rung 8).
 */
async function addOrUpdateStudent(): Promise<void> {
  const response = await dataApi.saveMe({});
  if (response && !response.ok && response.status !== 401 && response.status !== 503) {
    throw new Error(`Saving the student record failed with status ${response.status}`);
  }
}
