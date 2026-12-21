import { redirect } from "@sveltejs/kit";

export function load(): never {
  redirect(307, "/course/demo-course?course=%2Ftutors.json");
}
