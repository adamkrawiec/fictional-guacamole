import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { TeamMemberDto } from "../../../api/team-dto";
import { lastProps } from "../../../test/props";
import { Tooltip } from "../../tooltip/tooltip";
import { TeamMembersTable } from "./team-members-table";

vi.mock("../../tooltip/tooltip", () => ({
  Tooltip: vi.fn(({ children }: { children: ReactNode }) => children),
}));

const ada: TeamMemberDto = { id: "u1", name: "Ada" };
const nameless: TeamMemberDto = { id: "u2", name: "" };

function setup(removingIds: string[] = []) {
  const onRemove = vi.fn();
  render(
    <TeamMembersTable
      members={[ada, nameless]}
      teamName="Platform"
      removingIds={removingIds}
      onRemove={onRemove}
    />,
  );
  return { onRemove };
}

const removeButtons = () => screen.getAllByTestId("team-members-table-remove");

describe("TeamMembersTable", () => {
  it("shows each member's name in order, with (no name) for an empty name", () => {
    setup();

    expect(screen.getAllByTestId("team-members-table-name").map((el) => el.textContent)).toEqual([
      "Ada",
      "(no name)",
    ]);
  });

  it("labels the remove buttons with the member and the team", () => {
    setup();

    expect(removeButtons()[0]).toHaveAttribute("aria-label", "Remove Ada from Platform");
    expect(removeButtons()[1]).toHaveAttribute("aria-label", "Remove (no name) from Platform");
  });

  it("explains the remove button in a tooltip", () => {
    setup();

    expect(lastProps(Tooltip).text).toBe("Unassign from team");
  });

  it("emits the member whose remove button is clicked", async () => {
    const { onRemove } = setup();

    await userEvent.click(removeButtons()[1]);

    expect(onRemove).toHaveBeenCalledExactlyOnceWith(nameless);
  });

  it("has no actions column without onRemove", () => {
    render(<TeamMembersTable members={[ada]} teamName="Platform" removingIds={[]} />);

    expect(screen.getAllByRole("columnheader")).toHaveLength(1);
    expect(screen.queryByTestId("team-members-table-remove")).not.toBeInTheDocument();
  });

  it("disables only the rows being removed", () => {
    setup(["u2"]);

    expect(removeButtons()[0]).toBeEnabled();
    expect(removeButtons()[1]).toBeDisabled();
  });
});
