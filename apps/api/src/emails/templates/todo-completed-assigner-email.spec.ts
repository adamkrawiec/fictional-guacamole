import { describe, expect, it } from "vitest";
import { TodoCompletedAssignerEmail } from "./todo-completed-assigner-email";

const props = {
  ownerName: "Ada",
  title: "Plan the trip",
  completedAt: "2026-12-15T14:03:00.000Z",
  completedByOwner: true,
};

describe("TodoCompletedAssignerEmail", () => {
  it("tells the assigner the owner completed the todo, with a readable UTC date", () => {
    const email = TodoCompletedAssignerEmail(props);

    expect(email.subject).toBe("Ada completed todo");
    expect(email.text).toBe(
      "Todo assigned to Ada - Plan the trip was completed on 15 December 2026 at 14:03 UTC",
    );
  });

  it("doesn't credit the owner when someone else completed it", () => {
    const email = TodoCompletedAssignerEmail({ ...props, completedByOwner: false });

    expect(email.subject).toBe("Todo assigned to Ada was completed");
  });

  it("escapes the owner's name and the title in HTML", () => {
    const email = TodoCompletedAssignerEmail({
      ...props,
      ownerName: "<i>Ada</i>",
      title: "<b>x</b>",
    });

    expect(email.html).not.toMatch(/<i>|<b>/);
    expect(email.html).toContain("&lt;i&gt;Ada&lt;/i&gt; - &lt;b&gt;x&lt;/b&gt;");
  });
});
