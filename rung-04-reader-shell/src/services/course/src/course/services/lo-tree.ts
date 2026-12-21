export interface CourseAddress {
  courseId: string;
  courseUrl: string;
  protocol: "http:" | "https:";
}

/** Resolve a Tutors course ID, hostname, or URL into its tutors.json endpoint. */
export function determineCourseUrl(input: string): CourseAddress {
  const value = input.trim();
  if (!value) throw new Error("A course ID or URL is required");
  const bareId = /^[^./:?#]+$/.test(value) && value !== "localhost";
  const target = bareId ? `${value}.netlify.app` : value;
  let url: URL;
  try { url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(target) ? target : `https://${target}`); }
  catch { throw new Error(`Malformed course URL: ${input}`); }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) throw new Error(`Unsupported course URL: ${input}`);
  const path = url.pathname.replace(/\/+$/, "").replace(/\/tutors\.json$/i, "");
  const protocol = url.protocol === "http:" || url.hostname === "localhost" || /^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname) ? "http:" : "https:";
  const courseUrl = `${url.host}${path}`;
  const courseId = bareId ? value : url.hostname.endsWith(".netlify.app") ? courseUrl.replace(".netlify.app", "") : courseUrl;
  return { courseId, courseUrl, protocol };
}
