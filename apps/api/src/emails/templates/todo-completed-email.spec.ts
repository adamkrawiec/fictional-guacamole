import { describe, expect, it } from "vitest";
import { TodoCompletedEmail } from "./todo-completed-email";

const completedAt = "2026-12-15T14:03:00.000Z";

describe("TodoCompletedEmail", () => {
  it("confirms the completion with the title and a readable UTC date", () => {
    const email = TodoCompletedEmail({ title: "Plan the trip", completedAt });

    expect(email.subject).toBe("todo completed");
    expect(email.text).toBe(
      "Your todo Plan the trip was completed on 15 December 2026 at 14:03 UTC",
    );
  });

  it("escapes the title in HTML", () => {
    const email = TodoCompletedEmail({ title: "<b>trip</b>", completedAt });

    expect(email.html).not.toContain("<b>");
    expect(email.html).toContain("&lt;b&gt;trip&lt;/b&gt;");
  });
});
