import { loadEmailTemplate } from "../load-email-template";
import { formatEmailDate, type RenderedEmail } from "../rendered-email";

type TodoCompletedAssignerEmailProps = {
  ownerName: string;
  title: string;
  completedAt: string;
  completedByOwner: boolean;
};

const renderBody = loadEmailTemplate<"ownerName" | "title" | "date">(
  "todos/completed-assigner-email",
);

export function TodoCompletedAssignerEmail({
  ownerName,
  title,
  completedAt,
  completedByOwner,
}: TodoCompletedAssignerEmailProps): RenderedEmail {
  return {
    subject: completedByOwner
      ? `${ownerName} completed todo`
      : `Todo assigned to ${ownerName} was completed`,
    ...renderBody({ ownerName, title, date: formatEmailDate(completedAt) }),
  };
}
