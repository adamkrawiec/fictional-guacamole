import { describe, expect, it } from "vitest";
import { TodoStartsEmail } from "./starts-email";

const deadline = "Thu Dec 24 2099";

describe("TodoStartsEmail", () => {
  it("names the todo in the subject", () => {
    const email = TodoStartsEmail({ title: "Plan the trip", deadline });

    expect(email.subject).toBe("your todo Plan the trip starts today");
  });

  it("tells the owner the todo starts today and when it is due", () => {
    const email = TodoStartsEmail({ title: "Plan the trip", deadline });

    expect(email.text).toBe(
      "Please be informed your todo Plan the trip starts today. Complete the todo by Thu Dec 24 2099",
    );
  });

  it("names the assigner when someone else assigned the todo", () => {
    const email = TodoStartsEmail({ title: "Plan the trip", deadline, assignerName: "Ada" });

    expect(email.text).toBe(
      "Please be informed your todo Plan the trip assigned by Ada starts today. Complete the todo by Thu Dec 24 2099",
    );
  });

  it("escapes the title and assigner in HTML", () => {
    const email = TodoStartsEmail({ title: "<b>trip</b>", deadline, assignerName: "<i>Ada</i>" });

    expect(email.html).not.toContain("<b>");
    expect(email.html).toContain("&lt;b&gt;trip&lt;/b&gt;");
    expect(email.html).toContain("&lt;i&gt;Ada&lt;/i&gt;");
  });
});
