import { loadEmailTemplate } from "../load-email-template";
import type { RenderedEmail } from "../rendered-email";

type TodoStartsEmailProps = {
  title: string;
  deadline: string;
  assignerName?: string;
};

const renderBody = loadEmailTemplate<"title" | "deadline" | "assignerName">("todos/starts-email");

export function TodoStartsEmail({
  title,
  deadline,
  assignerName,
}: TodoStartsEmailProps): RenderedEmail {
  return {
    subject: `your todo ${title} starts today`,
    ...renderBody({ title, deadline, assignerName: assignerName ?? "" }),
  };
}
