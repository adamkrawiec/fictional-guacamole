import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserSelect } from "./user-select";

const people = [
  { id: "u1", name: "Ada Lovelace", email: "ada@example.com" },
  { id: "u2", name: "Alan Turing", email: "alan@example.com" },
  { id: "u3", name: "Grace Hopper", email: "grace@example.com" },
];

function mockUsersApi() {
  const fetchMock = vi.fn(async (url: string) => {
    const name = new URL(url, "http://localhost").searchParams.get("name") ?? "";
    return Response.json({
      users: people.filter((user) => user.name.toLowerCase().includes(name.toLowerCase())),
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("UserSelect", () => {
  it("waits for at least 2 characters before searching", async () => {
    const fetchMock = mockUsersApi();
    render(<UserSelect label="Owner" debounceMs={20} />);

    await userEvent.type(screen.getByLabelText("Owner"), "a");
    await new Promise((resolve) => setTimeout(resolve, 60));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("debounces typing into one request to the endpoint with the name param", async () => {
    const fetchMock = mockUsersApi();
    render(<UserSelect label="Owner" debounceMs={50} />);

    await userEvent.type(screen.getByLabelText("Owner"), "gra");

    expect(await screen.findByRole("option", { name: /Grace Hopper/ })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/users?name=gra", expect.anything());
  });

  it("uses the endpoint it is given, keeping that endpoint's own query params", async () => {
    const fetchMock = mockUsersApi();
    render(<UserSelect label="Owner" endpoint="/api/people?role=user" debounceMs={0} />);

    await userEvent.type(screen.getByLabelText("Owner"), "ad");

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith("/api/people?role=user&name=ad", expect.anything()),
    );
  });

  it("cancels the previous request, so a late answer can't replace newer results", async () => {
    const pending: { url: string; signal: AbortSignal; answer: (res: Response) => void }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (url: string, init: RequestInit) =>
          new Promise<Response>((resolve) => {
            pending.push({ url, signal: init.signal as AbortSignal, answer: resolve });
          }),
      ),
    );
    render(<UserSelect label="Owner" debounceMs={0} />);
    const input = screen.getByLabelText("Owner");

    await userEvent.type(input, "al");
    await waitFor(() => expect(pending).toHaveLength(1));
    await userEvent.type(input, "a");
    await waitFor(() => expect(pending).toHaveLength(2));

    expect(pending[0].signal.aborted).toBe(true);
    pending[1].answer(Response.json({ users: [people[1]] }));
    expect(await screen.findByRole("option", { name: /Alan Turing/ })).toBeInTheDocument();
    pending[0].answer(Response.json({ users: [people[0]] }));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByRole("option", { name: /Ada Lovelace/ })).not.toBeInTheDocument();
  });

  it("shows an error when the request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );
    render(<UserSelect label="Owner" debounceMs={0} />);

    await userEvent.type(screen.getByLabelText("Owner"), "ad");

    expect(await screen.findByText("Could not load users")).toBeInTheDocument();
  });

  it("emits only the chosen user's ID and fills the hidden form field", async () => {
    mockUsersApi();
    const onChange = vi.fn();
    const { container } = render(
      <UserSelect label="Owner" name="ownerId" onChange={onChange} debounceMs={0} />,
    );

    await userEvent.type(screen.getByLabelText("Owner"), "alan");
    await userEvent.click(await screen.findByRole("option", { name: /Alan Turing/ }));

    expect(onChange).toHaveBeenCalledWith("u2");
    expect(screen.getByLabelText("Owner")).toHaveValue("Alan Turing");
    expect(container.querySelector('input[type="hidden"][name="ownerId"]')).toHaveValue("u2");
  });

  it("clears the selection when the form resets value to null", async () => {
    mockUsersApi();
    const { rerender } = render(<UserSelect label="Owner" value={undefined} debounceMs={0} />);
    await userEvent.type(screen.getByLabelText("Owner"), "alan");
    await userEvent.click(await screen.findByRole("option", { name: /Alan Turing/ }));
    expect(screen.getByLabelText("Owner")).toHaveValue("Alan Turing");

    rerender(<UserSelect label="Owner" value={null} debounceMs={0} />);

    await waitFor(() => expect(screen.getByLabelText("Owner")).toHaveValue(""));
  });
});
