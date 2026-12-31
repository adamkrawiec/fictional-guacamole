import { describe, expect, it } from "vitest";
import { TodoCompletedAssignerEmail } from "./completed-assigner-email";

const props = {
  ownerName: "Ada",
  title: "Plan the trip",
  completedAt: "2026-12-15T14:03:00.000Z",
};

describe("TodoCompletedAssignerEmail", () => {
  it("tells the assigner the owner completed the todo, with a readable UTC date", () => {
    const email = TodoCompletedAssignerEmail(props);

    expect(email.subject).toBe("Ada completed todo");
    expect(email.text).toBe(
      "Todo assigned to Ada - Plan the trip was completed on 15 December 2026 at 14:03 UTC",
    );
  });
});
