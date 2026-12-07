import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserSelect } from "./user-select";

const people = [
  { id: "u1", name: "Ada Lovelace", email: "ada@example.com" },
  { id: "u2", name: "Alan Turing", email: "alan@example.com" },
  { id: "u3", name: "Grace Hopper", email: "grace@example.com" },
];

function StatefulForm({ initial }: { initial: string | null }) {
  const [ownerId, setOwnerId] = useState<string | null>(initial);
  return (
    <>
      <UserSelect
        label="Owner"
        name="ownerId"
        value={ownerId}
        onChange={setOwnerId}
        debounceMs={0}
      />
      <output>{ownerId ?? "none"}</output>
      <button type="button" onClick={() => setOwnerId(null)}>
        Reset
      </button>
    </>
  );
}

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

  describe("as a controlled field", () => {
    function mockUsersAndLookups() {
      const fetchMock = vi.fn(async (url: string) => {
        const lookup = url.match(/^\/api\/users\/([^?]+)$/);
        if (lookup) {
          const user = people.find((person) => person.id === decodeURIComponent(lookup[1]));
          return user ? Response.json({ user }) : new Response(null, { status: 404 });
        }
        const name = new URL(url, "http://localhost").searchParams.get("name") ?? "";
        return Response.json({
          users: people.filter((user) => user.name.toLowerCase().includes(name.toLowerCase())),
        });
      });
      vi.stubGlobal("fetch", fetchMock);
      return fetchMock;
    }

    it("shows the user for an ID it is given, carrying the ID even before the lookup answers", async () => {
      let answerLookup: (response: Response) => void = () => {};
      const fetchMock = vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            answerLookup = resolve;
          }),
      );
      vi.stubGlobal("fetch", fetchMock);
      const { container } = render(<UserSelect label="Owner" name="ownerId" value="u2" />);

      expect(container.querySelector('input[type="hidden"][name="ownerId"]')).toHaveValue("u2");
      expect(fetchMock).toHaveBeenCalledWith("/api/users/u2", expect.anything());

      answerLookup(Response.json({ user: people[1] }));

      await waitFor(() => expect(screen.getByLabelText("Owner")).toHaveValue("Alan Turing"));
    });

    it("follows the form's state: picking updates it, and resetting clears the picker", async () => {
      const fetchMock = mockUsersAndLookups();
      const user = userEvent.setup();
      render(<StatefulForm initial={null} />);

      await user.type(screen.getByLabelText("Owner"), "grace");
      await user.click(await screen.findByRole("option", { name: /Grace Hopper/ }));

      expect(screen.getByText("u3")).toBeInTheDocument();
      expect(screen.getByLabelText("Owner")).toHaveValue("Grace Hopper");
      expect(fetchMock).not.toHaveBeenCalledWith("/api/users/u3", expect.anything());

      await user.click(screen.getByRole("button", { name: "Reset" }));

      expect(screen.getByText("none")).toBeInTheDocument();
      await waitFor(() => expect(screen.getByLabelText("Owner")).toHaveValue(""));
    });

    it("stays on the form's value when the form doesn't store the pick", async () => {
      mockUsersAndLookups();
      const onChange = vi.fn();
      const user = userEvent.setup();
      render(<UserSelect label="Owner" value={null} onChange={onChange} debounceMs={0} />);

      await user.type(screen.getByLabelText("Owner"), "alan");
      await user.click(await screen.findByRole("option", { name: /Alan Turing/ }));

      expect(onChange).toHaveBeenCalledWith("u2");
      await waitFor(() => expect(screen.getByLabelText("Owner")).toHaveValue(""));
    });

    it("looks up a new user when the value changes, cancelling the previous lookup", async () => {
      const pending: { url: string; signal: AbortSignal }[] = [];
      vi.stubGlobal(
        "fetch",
        vi.fn((url: string, init: RequestInit) => {
          pending.push({ url, signal: init.signal as AbortSignal });
          return new Promise<Response>(() => {});
        }),
      );
      const { rerender } = render(<UserSelect label="Owner" value="u1" />);

      rerender(<UserSelect label="Owner" value="u3" />);

      expect(pending.map(({ url }) => url)).toEqual(["/api/users/u1", "/api/users/u3"]);
      expect(pending[0].signal.aborted).toBe(true);
      expect(pending[1].signal.aborted).toBe(false);
    });
  });

  it("emits null when the input is cleared", async () => {
    mockUsersApi();
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<UserSelect label="Owner" onChange={onChange} debounceMs={0} />);
    await user.type(screen.getByLabelText("Owner"), "alan");
    await user.click(await screen.findByRole("option", { name: /Alan Turing/ }));

    await user.clear(screen.getByLabelText("Owner"));

    expect(onChange.mock.calls).toEqual([["u2"], [null]]);
  });

  it("closes the list with Escape without changing the selection", async () => {
    mockUsersApi();
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<UserSelect label="Owner" onChange={onChange} debounceMs={0} />);
    await user.type(screen.getByLabelText("Owner"), "alan");
    await user.click(await screen.findByRole("option", { name: /Alan Turing/ }));
    await user.type(screen.getByLabelText("Owner"), "{Backspace}");
    onChange.mockClear();
    await screen.findByRole("option", { name: /Alan Turing/ });

    await user.keyboard("{Escape}");

    await waitFor(() => expect(screen.queryByRole("option")).not.toBeInTheDocument());
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Owner")).toHaveValue("Alan Turing");
  });
});
