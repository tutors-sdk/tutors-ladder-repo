/**
 * Where the security tests publish their courses: an HTTP server that answers /tutors.json for a course
 * id, as a course's own host would. The reader's server reads a course's educators from here, and only
 * from here (PRIVATE_COURSE_HOSTS names it), so the tests decide who teaches what.
 */
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

export interface CourseHost {
  /** host:port, as it goes in PRIVATE_COURSE_HOSTS and in a course id. */
  host: string;
  /** Publish a course at `/<path>/tutors.json` (or at the root for ""), with these educators. */
  publish(path: string, educators: string[]): void;
  /** The course id the reader gives the course published at `path`. */
  courseId(path: string): string;
  /** Make the host fail every request with 503 until called again with false. */
  down(isDown: boolean): void;
  close(): Promise<void>;
}

export async function startCourseHost(): Promise<CourseHost> {
  const courses = new Map<string, string[]>();
  let isDown = false;
  const server: Server = createServer((req, res) => {
    if (isDown) {
      res.writeHead(503).end();
      return;
    }
    const match = /^\/(?:(.+)\/)?tutors\.json$/.exec(new URL(req.url ?? "/", "http://localhost").pathname);
    const educators = match ? courses.get(match[1] ?? "") : undefined;
    if (!educators) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ title: `Course ${match![1] ?? "home"}`, properties: { credits: "Test" }, enrollment: { educators } }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const host = `127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    host,
    publish: (path, educators) => void courses.set(path, educators),
    courseId: (path) => (path ? `${host}%2F${path}` : host),
    down: (value) => void (isDown = value),
    close: () => new Promise((resolve) => server.close(() => resolve()))
  };
}
