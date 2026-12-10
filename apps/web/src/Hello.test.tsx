import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./api/client";
import { getHello } from "./api/hello";
import { Hello } from "./Hello";

vi.mock("./api/hello", () => ({ getHello: vi.fn() }));

describe("Hello", () => {
  it("shows a loading state, then the message from the API", async () => {
    vi.mocked(getHello).mockResolvedValue("hello world");

    render(<Hello />);

    expect(screen.getByTestId("hello-loading")).toBeInTheDocument();
    expect(await screen.findByTestId("hello-message")).toHaveTextContent("API says: hello world");
    expect(getHello).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  it.each([
    [new ApiError(500), "Could not reach the API: API responded with 500"],
    [new TypeError("Failed to fetch"), "Could not reach the API: Failed to fetch"],
  ])("shows an error when loading fails (%s)", async (error, message) => {
    vi.mocked(getHello).mockRejectedValue(error);

    render(<Hello />);

    expect(await screen.findByTestId("hello-error")).toHaveTextContent(message);
  });

  it("cancels the request on unmount", () => {
    vi.mocked(getHello).mockReturnValue(new Promise(() => {}));
    const { unmount } = render(<Hello />);

    unmount();

    expect(vi.mocked(getHello).mock.calls[0][0]?.aborted).toBe(true);
  });
});
