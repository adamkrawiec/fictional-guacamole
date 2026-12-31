import { loadEmailTemplate } from "../load-email-template";
import type { RenderedEmail } from "../rendered-email";

type TodoDueTomorrowEmailProps = {
  title: string;
};

const renderBody = loadEmailTemplate<"title">("todos/due-tomorrow-email");

export function TodoDueTomorrowEmail({ title }: TodoDueTomorrowEmailProps): RenderedEmail {
  return {
    subject: `Todo due tomorrow: ${title}`,
    ...renderBody({ title }),
  };
}
