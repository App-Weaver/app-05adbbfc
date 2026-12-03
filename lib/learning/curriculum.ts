import data from "./curriculum.json";
import type { Course, Lesson } from "./types";

export const COURSES = data as Course[];

export type PathLesson = Lesson & {
  id: string;
  courseSlug: string;
  courseTitle: string;
  index: number;
  href: string;
};

export const PATH: PathLesson[] = COURSES.flatMap((course) =>
  course.lessons.map((lesson) => ({
    ...lesson,
    id: `${course.slug}/${lesson.slug}`,
    courseSlug: course.slug,
    courseTitle: course.title,
    index: 0,
    href: `/learn/${course.slug}/${lesson.slug}`,
  })),
).map((l, index) => ({ ...l, index }));

const BY_ID = new Map(PATH.map((l) => [l.id, l]));

export function findLesson(courseSlug: string, lessonSlug: string): PathLesson | null {
  return BY_ID.get(`${courseSlug}/${lessonSlug}`) ?? null;
}

export function lessonById(id: string): PathLesson | null {
  return BY_ID.get(id) ?? null;
}

export function quizPassMark(total: number) {
  return Math.ceil((total * 2) / 3);
}

export const SOLUTION_AFTER_ATTEMPTS = 3;
