// The messages that go through the email queue (SQS in production). Add a type to the union for
// each email the app sends.
export type VerifyEmailJob = {
  type: "verify-email";
  to: string;
  name: string;
  url: string; // Better Auth's signed verification link
};

export type TodoCompletedEmailJob = {
  type: "todo-completed";
  to: string;
  title: string;
  completedAt: string;
};

export type TodoCompletedAssignerEmailJob = {
  type: "todo-completed-assigner";
  to: string;
  ownerName: string;
  title: string;
  completedAt: string;
};

export type TodoStartsEmailJob = {
  type: "todo-starts";
  to: string;
  title: string;
  deadline: string;
  assignerName?: string;
};

export type TodoDueTomorrowEmailJob = {
  type: "todo-due-tomorrow";
  to: string;
  title: string;
};

export type EmailJob =
  | VerifyEmailJob
  | TodoCompletedEmailJob
  | TodoCompletedAssignerEmailJob
  | TodoStartsEmailJob
  | TodoDueTomorrowEmailJob;
