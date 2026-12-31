import { loadEmailTemplate } from "../load-email-template";
import { formatEmailDate, type RenderedEmail } from "../rendered-email";

type TodoCompletedEmailProps = {
  title: string;
  completedAt: string;
};

const renderBody = loadEmailTemplate<"title" | "date">("todos/completed-email");

export function TodoCompletedEmail({ title, completedAt }: TodoCompletedEmailProps): RenderedEmail {
  return {
    subject: "todo completed",
    ...renderBody({ title, date: formatEmailDate(completedAt) }),
  };
}
