import { escapeHtml, formatEmailDate, type RenderedEmail } from "./rendered-email";

type TodoCompletedAssignerEmailProps = {
  ownerName: string;
  title: string;
  completedAt: string;
  completedByOwner: boolean;
};

export function TodoCompletedAssignerEmail({
  ownerName,
  title,
  completedAt,
  completedByOwner,
}: TodoCompletedAssignerEmailProps): RenderedEmail {
  const date = formatEmailDate(completedAt);

  return {
    subject: completedByOwner
      ? `${ownerName} completed todo`
      : `Todo assigned to ${ownerName} was completed`,
    text: `Todo assigned to ${ownerName} - ${title} was completed on ${date}`,
    html: `<p>Todo assigned to ${escapeHtml(ownerName)} - ${escapeHtml(title)} was completed on ${date}</p>`,
  };
}
