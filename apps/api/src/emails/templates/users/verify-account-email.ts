import { loadEmailTemplate } from "../load-email-template";
import type { RenderedEmail } from "../rendered-email";

type VerifyAccountEmailProps = {
  name: string;
  url: string; // Better Auth's signed verification link
};

const renderBody = loadEmailTemplate<"greeting" | "url">("users/verify-account-email");

// Sent on sign-up (and on resend): the user must open the link before they can sign in
export function VerifyAccountEmail({ name, url }: VerifyAccountEmailProps): RenderedEmail {
  return {
    subject: "Confirm your email for Fictional Guacamole",
    ...renderBody({ greeting: name ? `Hello ${name},` : "Hello,", url }),
  };
}
