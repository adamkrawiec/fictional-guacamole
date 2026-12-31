import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { EditTeam } from "../../components/teams/edit-team";
import { lastProps } from "../../test/props";
import { TeamEditPage } from "./TeamEditPage";

vi.mock("../../components/teams/edit-team", () => ({ EditTeam: vi.fn(() => null) }));

describe("TeamEditPage", () => {
  it("shows the heading and edits the team from the id in the URL", () => {
    render(
      <MemoryRouter initialEntries={["/teams/7/edit"]}>
        <Routes>
          <Route path="/teams/:id/edit" element={<TeamEditPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Edit team");
    expect(lastProps(EditTeam)).toEqual({ id: "7" });
  });
});
