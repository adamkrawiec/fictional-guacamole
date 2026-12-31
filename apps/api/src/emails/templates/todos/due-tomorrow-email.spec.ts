import { describe, expect, it } from "vitest";
import { TodoDueTomorrowEmail } from "./due-tomorrow-email";

describe("TodoDueTomorrowEmail", () => {
  it("names the todo in the subject", () => {
    expect(TodoDueTomorrowEmail({ title: "Plan the trip" }).subject).toBe(
      "Todo due tomorrow: Plan the trip",
    );
  });

  it("reminds the owner the todo is due tomorrow", () => {
    expect(TodoDueTomorrowEmail({ title: "Plan the trip" }).text).toBe(
      "This is to kindly remind you your todo Plan the trip is due tomorrow. Please complete the todo before the deadline pass",
    );
  });

  it("shows the title in bold in HTML", () => {
    expect(TodoDueTomorrowEmail({ title: "Plan the trip" }).html).toContain(
      "your todo <b>Plan the trip</b> is due tomorrow",
    );
  });

  it("escapes the title in HTML", () => {
    const email = TodoDueTomorrowEmail({ title: "<i>trip</i>" });

    expect(email.html).not.toContain("<i>");
    expect(email.html).toContain("<b>&lt;i&gt;trip&lt;/i&gt;</b>");
  });
});
