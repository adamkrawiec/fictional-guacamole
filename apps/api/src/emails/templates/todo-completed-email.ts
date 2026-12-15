import { escapeHtml, formatEmailDate, type RenderedEmail } from "./rendered-email";

type TodoCompletedEmailProps = {
  title: string;
  completedAt: string;
};

export function TodoCompletedEmail({ title, completedAt }: TodoCompletedEmailProps): RenderedEmail {
  const date = formatEmailDate(completedAt);

  return {
    subject: "todo completed",
    text: `Your todo ${title} was completed on ${date}`,
    html: `<p>Your todo ${escapeHtml(title)} was completed on ${date}</p>`,
  };
}
