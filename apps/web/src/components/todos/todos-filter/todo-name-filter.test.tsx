import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { TodoNameFilter } from "./todo-name-filter";

describe("TodoNameFilter", () => {
  it("shows the value it is given", () => {
    render(<TodoNameFilter value="milk" onChange={() => {}} />);

    expect(screen.getByLabelText("Filter by title")).toHaveValue("milk");
  });

  it("reports every change, without calling the API", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onChange = vi.fn();
    render(<TodoNameFilter value="" onChange={onChange} />);

    await userEvent.type(screen.getByLabelText("Filter by title"), "a");

    expect(onChange).toHaveBeenCalledWith("a");
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
