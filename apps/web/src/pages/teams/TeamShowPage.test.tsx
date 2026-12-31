import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { TeamShow } from "../../components/teams/team-show/team-show";
import { lastProps } from "../../test/props";
import { TeamShowPage } from "./TeamShowPage";

vi.mock("../../components/teams/team-show/team-show", () => ({ TeamShow: vi.fn(() => null) }));

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/teams/7"]}>
      <Routes>
        <Route path="/teams/:id" element={<TeamShowPage />} />
      </Routes>
    </MemoryRouter>,
  );

describe("TeamShowPage", () => {
  it("links back to the teams list", () => {
    renderPage();

    expect(screen.getByTestId("team-show-back-link")).toHaveAttribute("href", "/teams");
  });

  it("shows the heading and the team from the id in the URL", () => {
    renderPage();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Team");
    expect(lastProps(TeamShow)).toEqual({ id: "7" });
  });
});
