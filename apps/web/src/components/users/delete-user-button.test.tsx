import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../../api/client";
import { deleteUser } from "../../api/users";
import { DeleteUserButton } from "./delete-user-button";

vi.mock("../../api/users", () => ({ deleteUser: vi.fn() }));

function setup({ confirm = true }: { confirm?: boolean } = {}) {
  vi.spyOn(window, "confirm").mockReturnValue(confirm);
  const onDeleted = vi.fn();
  const onError = vi.fn();
  render(
    <DeleteUserButton
      endpoint="/api/users/u1"
      userLabel="Ada"
      onDeleted={onDeleted}
      onError={onError}
    />,
  );
  return { onDeleted, onError, button: screen.getByTestId("delete-user-button") };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DeleteUserButton", () => {
  it("is an icon button labelled for screen readers", () => {
    const { button } = setup();

    expect(button).toHaveAttribute("aria-label", "Delete Ada");
    expect(button).toHaveAttribute("title", "Delete Ada");
  });

  it("asks first, then deletes through the endpoint it is given", async () => {
    vi.mocked(deleteUser).mockResolvedValue();
    const { button, onDeleted } = setup();

    await userEvent.click(button);

    expect(window.confirm).toHaveBeenCalledWith("Delete Ada? This can't be undone.");
    expect(deleteUser).toHaveBeenCalledWith("/api/users/u1");
    expect(onDeleted).toHaveBeenCalled();
  });

  it("does nothing when the confirmation is cancelled", async () => {
    const { button, onDeleted } = setup({ confirm: false });

    await userEvent.click(button);

    expect(deleteUser).not.toHaveBeenCalled();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it("is disabled while deleting", async () => {
    vi.mocked(deleteUser).mockReturnValue(new Promise(() => {}));
    const { button } = setup();

    await userEvent.click(button);

    expect(button).toBeDisabled();
  });

  it.each([
    [new ApiError(403, "You can't delete your own account"), "You can't delete your own account"],
    [new ApiError(500), "Deleting failed (500)"],
    [new TypeError("Failed to fetch"), "Could not reach the server. Please try again."],
  ])("reports why deleting failed (%s)", async (error, message) => {
    vi.mocked(deleteUser).mockRejectedValue(error);
    const { button, onDeleted, onError } = setup();

    await userEvent.click(button);

    expect(onError).toHaveBeenCalledWith(message);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(button).toBeEnabled();
  });
});
