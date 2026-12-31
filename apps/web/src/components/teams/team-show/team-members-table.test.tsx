import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { TeamMemberDto } from "../../../api/team-dto";
import { lastProps } from "../../../test/props";
import { Tooltip } from "../../tooltip/tooltip";
import { UserCell } from "../../users/user-cell";
import { TeamMembersTable } from "./team-members-table";

vi.mock("../../users/user-cell", () => ({ UserCell: vi.fn(() => null) }));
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
  it("passes each member in order to the user cell", () => {
    setup();

    expect(vi.mocked(UserCell).mock.calls.map(([props]) => props.user)).toEqual([ada, nameless]);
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

  it("offers no remove buttons without a remove handler", () => {
    render(<TeamMembersTable members={[ada]} teamName="Platform" removingIds={[]} />);

    expect(screen.queryByTestId("team-members-table-remove")).not.toBeInTheDocument();
  });

  it("disables only the rows being removed", () => {
    setup(["u2"]);

    expect(removeButtons()[0]).toBeEnabled();
    expect(removeButtons()[1]).toBeDisabled();
  });
});
