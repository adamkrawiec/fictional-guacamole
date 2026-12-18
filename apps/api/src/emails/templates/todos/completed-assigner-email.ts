import { loadEmailTemplate } from "../load-email-template";
import { formatEmailDate, type RenderedEmail } from "../rendered-email";

type TodoCompletedAssignerEmailProps = {
  ownerName: string;
  title: string;
  completedAt: string;
};

const renderBody = loadEmailTemplate<"ownerName" | "title" | "date">(
  "todos/completed-assigner-email",
);

export function TodoCompletedAssignerEmail({
  ownerName,
  title,
  completedAt,
}: TodoCompletedAssignerEmailProps): RenderedEmail {
  return {
    subject: `${ownerName} completed todo`,
    ...renderBody({ ownerName, title, date: formatEmailDate(completedAt) }),
  };
}
