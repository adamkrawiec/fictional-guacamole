import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { lastProps } from "../../../test/props";
import { TodosList } from "../todos-list/todos-list";
import { MyTodos } from "./my-todos";

vi.mock("../todos-list/todos-list", () => ({ TodosList: vi.fn(() => null) }));

describe("MyTodos", () => {
  it("lists the signed-in user's todos, with the add form without the owner field, and the title filter", () => {
    render(<MyTodos />);

    expect(lastProps(TodosList)).toEqual({
      endpoint: "/api/todos/my",
      canAdd: true,
      formFields: ["title", "startsAt", "deadline"],
      filters: ["title"],
    });
  });
});
