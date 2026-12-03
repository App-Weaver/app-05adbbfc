export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
};

export type ExerciseCheck = {
  label: string;
  pattern: string;
  flags?: string;
  /** When true the check passes only if the pattern does NOT match. */
  forbid?: boolean;
  hint: string;
};

export type Exercise = {
  prompt: string;
  rails: string;
  starter: string;
  checks: ExerciseCheck[];
  solution: string;
};

export type Lesson = {
  slug: string;
  title: string;
  summary: string;
  minutes: number;
  body: string;
  quiz: QuizQuestion[];
  exercise: Exercise;
};

export type Course = {
  slug: string;
  title: string;
  description: string;
  lessons: Lesson[];
};

export type CheckResult = { label: string; passed: boolean; hint: string };
