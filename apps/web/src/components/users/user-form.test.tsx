import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import { type SavedUser, saveUser } from "../../api/users";
import { UserForm } from "./user-form";

vi.mock("../../api/users", () => ({ saveUser: vi.fn() }));

const ada: SavedUser = { id: "u1", name: "Ada", email: "ada@example.com" };

const nameInput = () => screen.getByTestId("user-form-name-input");
const emailInput = () => screen.getByTestId("user-form-email-input");
const submit = () => screen.getByTestId("user-form-submit");

async function fillInAndSave(name: string, email: string) {
  const user = userEvent.setup();
  await user.clear(nameInput());
  if (name) await user.type(nameInput(), name);
  await user.clear(emailInput());
  await user.type(emailInput(), email);
  await user.click(submit());
}

describe("UserForm", () => {
  describe("blank (adding)", () => {
    it("starts empty", () => {
      render(<UserForm endpoint="/api/users" />);

      expect(nameInput()).toHaveValue("");
      expect(emailInput()).toHaveValue("");
    });

    it("saves with POST by default, reports the verification link and empties the form", async () => {
      vi.mocked(saveUser).mockResolvedValue(ada);
      const onSaved = vi.fn();
      render(<UserForm endpoint="/api/users" onSaved={onSaved} />);

      await fillInAndSave("Ada", "ada@example.com");

      expect(await screen.findByTestId("user-form-saved")).toHaveTextContent(
        "Saved. We sent a verification link to ada@example.com.",
      );
      expect(saveUser).toHaveBeenCalledWith("/api/users", "POST", {
        name: "Ada",
        email: "ada@example.com",
      });
      expect(onSaved).toHaveBeenCalledWith(ada);
      expect(nameInput()).toHaveValue("");
      expect(emailInput()).toHaveValue("");
    });
  });

  describe("prefilled (editing)", () => {
    const edit = () =>
      render(
        <UserForm
          endpoint="/api/users/u1"
          method="PATCH"
          initialValues={{ name: ada.name, email: ada.email }}
        />,
      );

    it("starts with the given values", () => {
      edit();

      expect(nameInput()).toHaveValue("Ada");
      expect(emailInput()).toHaveValue("ada@example.com");
    });

    it("saves the changes with the given method and keeps them in the form", async () => {
      vi.mocked(saveUser).mockResolvedValue({ ...ada, name: "Ada Lovelace" });
      edit();

      await fillInAndSave("Ada Lovelace", "ada@example.com");

      expect(await screen.findByTestId("user-form-saved")).toHaveTextContent(/^Saved\.$/);
      expect(saveUser).toHaveBeenCalledWith("/api/users/u1", "PATCH", {
        name: "Ada Lovelace",
        email: "ada@example.com",
      });
      expect(nameInput()).toHaveValue("Ada Lovelace");
    });

    it("mentions the verification link when the email changed", async () => {
      vi.mocked(saveUser).mockResolvedValue({ ...ada, email: "new@example.com" });
      edit();

      await fillInAndSave("Ada", "new@example.com");

      expect(await screen.findByTestId("user-form-saved")).toHaveTextContent(
        "We sent a verification link to new@example.com",
      );
    });
  });

  it("disables the button while saving", async () => {
    let respond: (user: SavedUser) => void = () => {};
    vi.mocked(saveUser).mockReturnValue(
      new Promise<SavedUser>((resolve) => {
        respond = resolve;
      }),
    );
    render(<UserForm endpoint="/api/users" />);

    await fillInAndSave("", "ada@example.com");

    expect(submit()).toBeDisabled();
    expect(submit()).toHaveTextContent("Saving…");
    respond(ada);
    await screen.findByTestId("user-form-saved");
    expect(submit()).toBeEnabled();
  });

  it.each([
    [
      new ApiError(409, "A user with this email already exists"),
      "A user with this email already exists",
    ],
    [new ApiError(500), "Saving failed (500)"],
    [new TypeError("Failed to fetch"), "Could not reach the server. Please try again."],
  ])("shows an error and keeps what was typed when saving fails (%s)", async (error, message) => {
    vi.mocked(saveUser).mockRejectedValue(error);
    const onSaved = vi.fn();
    render(<UserForm endpoint="/api/users" onSaved={onSaved} />);

    await fillInAndSave("Ada", "ada@example.com");

    expect(await screen.findByTestId("user-form-error")).toHaveTextContent(message);
    expect(emailInput()).toHaveValue("ada@example.com");
    expect(onSaved).not.toHaveBeenCalled();
  });
});
