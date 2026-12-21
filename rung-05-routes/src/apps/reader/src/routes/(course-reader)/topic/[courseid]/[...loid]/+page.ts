import type { PageLoad } from "./$types.js";
import { courseService } from "@tutors/course/course";
import type { Topic } from "@tutors/model";

export const ssr = false;

export const load: PageLoad = async ({ params, url, fetch }) => {
  const topicId = url.pathname;
  const topic = (await courseService.readTopic(params.courseid, topicId, fetch)) as Topic;

  return {
    topic: topic
  };
};
